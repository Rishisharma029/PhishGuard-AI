import asyncio
import httpx
from datetime import datetime, timezone
from urllib.parse import urlparse
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import SessionLocal, get_db
from app.features.users.models import User
from app.features.users.dependencies import get_current_user
from app.features.scanner.models import Scan
from app.features.scanner.schemas import (
    ScanRequest, ScanResponse, ScanHistoryResponse,
    ScanHistoryItem, FeatureImportance
)
from app.features.scanner.analysis.registry import AnalysisEngine
from app.features.scanner.analysis.base import AnalyzerResult
from app.features.scanner.risk_pipeline import (
    RiskEngine, ConfidenceEngine, SeverityEngine,
    RecommendationEngine, ExplainabilityEngine
)

# Import all analyzers to trigger @AnalyzerRegistry.register decorators
import app.features.scanner.analysis.url_analyzer        # noqa: F401
import app.features.scanner.analysis.domain_analyzer     # noqa: F401
import app.features.scanner.analysis.dns_analyzer        # noqa: F401
import app.features.scanner.analysis.ssl_analyzer        # noqa: F401
import app.features.scanner.analysis.html_analyzer       # noqa: F401
import app.features.scanner.analysis.javascript_analyzer # noqa: F401
import app.features.scanner.analysis.redirect_analyzer   # noqa: F401

router = APIRouter(prefix="/scanner", tags=["Scanner"])

# Import orchestrator, versioning, and worker task
from app.features.scanner.orchestrator import AnalysisOrchestrator
from app.features.scanner.versioning import PipelineVersion
from app.workers.tasks.scanner_tasks import run_deep_path_analysis
from app.features.users.dependencies import RoleChecker

router = APIRouter(prefix="/scanner", tags=["Scanner"])

# Instantiate the pipeline engines
_orchestrator = AnalysisOrchestrator()
_recommender = RecommendationEngine()


def _extract_domain(url: str) -> str:
    """Extract the netloc (hostname) from a URL string."""
    try:
        parsed = urlparse(url if url.startswith("http") else f"http://{url}")
        return parsed.hostname or url
    except Exception:
        return url


def is_synthetic_domain(domain: str) -> bool:
    domain_lower = domain.lower()
    return (
        domain_lower == "localhost" or
        domain_lower.endswith((".example", ".test", ".invalid", ".localhost"))
    )


async def _fetch_geoip_location(ip: str) -> str:
    """Fetch country name for an IP address asynchronously from a public API."""
    if not ip or ip in ("Unknown", "status = unavailable", "status = skipped", "NXDOMAIN"):
        return "status = unavailable"
    if ip.startswith(("127.", "10.", "192.168.", "172.16.")):
        return "Local Network"
    try:
        async with httpx.AsyncClient(timeout=2.0) as client:
            resp = await client.get(f"http://ip-api.com/json/{ip}")
            if resp.status_code == 200:
                data = resp.json()
                country = data.get("country", "")
                country_code = data.get("countryCode", "")
                if country:
                    return f"{country} ({country_code})" if country_code else country
    except Exception:
        pass
    return "status = unavailable"


async def _extract_network_info(results: List[AnalyzerResult], domain: str) -> dict:
    """Consolidate real network parameters from analyzer results."""
    if is_synthetic_domain(domain):
        return {
            "ip_address": "status = skipped",
            "location": "Synthetic Test Domain",
            "registrar": "status = skipped",
            "domain_age": "status = skipped",
            "ssl_status": "status = skipped",
            "ssl_issuer": "status = skipped",
        }

    ip_address = "status = unavailable"
    registrar = "status = unavailable"
    domain_age = "status = unavailable"
    ssl_status = "status = unavailable"
    ssl_issuer = "status = unavailable"

    for r in results:
        fv = r.feature_vector or {}
        if r.analyzer_name == "dns_analyzer":
            ip_address = fv.get("dns.ip_address", "status = unavailable")
        elif r.analyzer_name == "ssl_analyzer":
            ssl_status = fv.get("ssl.status", "status = unavailable")
            ssl_issuer = fv.get("ssl.issuer", "status = unavailable")
        elif r.analyzer_name == "domain_analyzer":
            registrar = fv.get("domain.registrar", "status = unavailable")
            age_days = fv.get("domain.age_days")
            if isinstance(age_days, int):
                if age_days < 30:
                    domain_age = f"{age_days} days"
                elif age_days < 365:
                    domain_age = f"{age_days // 30} months"
                else:
                    domain_age = f"{age_days // 365} years"
            elif isinstance(age_days, str):
                domain_age = age_days

    # Fetch GeoIP asynchronously
    location = await _fetch_geoip_location(ip_address)

    return {
        "ip_address": ip_address,
        "location": location,
        "registrar": registrar,
        "domain_age": domain_age,
        "ssl_status": ssl_status,
        "ssl_issuer": ssl_issuer,
    }


@router.post("/scan", response_model=ScanResponse, status_code=status.HTTP_200_OK)
async def scan_url(
    body: ScanRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Run Fast Path analysis tracks (< 1s).
    If trusted (< 15 score), terminates immediately. Otherwise, delegates to Celery Deep Path
    or runs asynchronously inline on fallback.
    """
    url    = body.url.strip()
    domain = _extract_domain(url)

    # 1. Run Fast Path
    fast_score, sev, confidence, fast_results, fast_duration = await _orchestrator.run_fast_path(
        url, domain
    )
    
    # Check if we should short-circuit (adaptive pipeline logic)
    should_run_deep = fast_score >= 15.0
    is_deep_complete = not should_run_deep
    
    all_flags = [flag for r in fast_results for flag in r.flags]
    explanation = _orchestrator.explainer.compute(fast_results, fast_score, sev)
    scan_status = _orchestrator.severity.to_status(sev)
    
    # Get real network parameters from results
    net_info = await _extract_network_info(fast_results, domain)
    
    def get_analyzer_status(r: AnalyzerResult, dom: str) -> str:
        if is_synthetic_domain(dom) and r.analyzer_name != "url_analyzer":
            return "⏭ Synthetic Domain"
        elif r.error:
            if "timeout" in r.error.lower():
                return "❌ Timeout"
            elif "skipped" in r.error.lower() or "dns resolution failed" in r.error.lower():
                return "⏭ Skipped"
            else:
                return "❌ Failed"
        return "✅ Completed"

    feature_importance = [
        FeatureImportance(
            name=r.analyzer_name.replace("_", " ").title(),
            weight=r.weight,
            score=r.score,
            impact=round(r.weight * r.score / 100, 4),
            flags=r.flags,
            status=get_analyzer_status(r, domain),
        )
        for r in fast_results
    ]

    version_info = PipelineVersion()

    # 2. Persist initial scan record
    scan = Scan(
        url=url,
        domain=domain,
        risk_score=int(fast_score),
        status=scan_status,
        severity=sev,
        confidence=confidence,
        ai_explanation=explanation,
        scanned_at=datetime.now(timezone.utc),
        user_id=current_user.id,
        pipeline_version=version_info.pipeline_version,
        feature_schema_version=version_info.feature_schema_version,
        model_version=version_info.model_version,
        is_deep_path_complete=is_deep_complete,
        fast_path_score=fast_score,
        fast_path_duration_ms=fast_duration,
        deep_path_duration_ms=0.0,
        **net_info,
    )
    db.add(scan)
    await db.commit()
    await db.refresh(scan)

    # 3. If suspicious, delegate to Celery or run background task fallback
    if should_run_deep:
        # Prepare Fast Path results as serializable dicts
        fast_results_json = [
            {
                "analyzer_name": r.analyzer_name,
                "score": r.score,
                "weight": r.weight,
                "flags": r.flags,
                "explanation": r.explanation,
                "cached": r.cached,
                "duration_ms": r.duration_ms,
                "feature_vector": r.feature_vector
            }
            for r in fast_results
        ]
        
        # Define the inline background task runner
        async def _run_deep_inline(scan_id_val: int):
            try:
                async with SessionLocal() as session:
                    db_scan = await session.get(Scan, scan_id_val)
                    if not db_scan:
                        return
                    
                    # Prepare fast results
                    fast_res_obj = [
                        AnalyzerResult(
                            analyzer_name=r.analyzer_name,
                            score=r.score,
                            weight=r.weight,
                            flags=r.flags,
                            explanation=r.explanation,
                            cached=r.cached,
                            duration_ms=r.duration_ms,
                            feature_vector=r.feature_vector
                        )
                        for r in fast_results
                    ]
                    
                    final_score, deep_sev, deep_confidence, combined_results, deep_duration = await _orchestrator.run_deep_path(
                        url, domain, fast_res_obj
                    )
                    
                    explanation_deep = _orchestrator.explainer.compute(combined_results, final_score, deep_sev)
                    scan_status_deep = _orchestrator.severity.to_status(deep_sev)
                    
                    db_scan.risk_score = int(final_score)
                    db_scan.status = scan_status_deep
                    db_scan.severity = deep_sev
                    db_scan.confidence = deep_confidence
                    db_scan.ai_explanation = explanation_deep
                    db_scan.is_deep_path_complete = True
                    db_scan.deep_path_duration_ms = deep_duration
                    
                    # Extract final network info from combined results
                    final_net_info = await _extract_network_info(combined_results, domain)
                    for k, v in final_net_info.items():
                        setattr(db_scan, k, v)
                        
                    await session.commit()
                    logger.info(f"[Router] Inline background Deep Path completed for scan_id={scan_id_val}")
            except Exception as ex:
                logger.error(f"[Router] Inline background Deep Path failed for scan_id={scan_id_val}: {ex}")

        # Define Celery background dispatcher
        async def _dispatch_deep_path():
            try:
                # Run the synchronous .delay() socket connection in a separate thread
                # to prevent blocking the async event loop if Redis/Celery is down/timing out.
                await asyncio.to_thread(
                    run_deep_path_analysis.delay, url, domain, scan.id, fast_results_json
                )
                logger.info(f"[Router] Enqueued Deep Path analysis for scan_id={scan.id}")
            except Exception as e:
                logger.warning(f"[Router] Redis/Celery queue unavailable: {e}. Running Deep Path asynchronously inline.")
                await _run_deep_inline(scan.id)

        asyncio.create_task(_dispatch_deep_path())

    return ScanResponse(
        scan_id=scan.id,
        url=url,
        domain=domain,
        risk_score=fast_score,
        status=scan_status,
        severity=sev,
        confidence=confidence,
        ai_explanation=explanation,
        feature_importance=feature_importance,
        flags=all_flags,
        recommendations=_recommender.compute(sev, all_flags),
        scanned_at=scan.scanned_at,
        is_deep_path_complete=is_deep_complete,
        fast_path_score=fast_score,
        fast_path_duration_ms=fast_duration,
        deep_path_duration_ms=0.0,
        pipeline_version=version_info.pipeline_version,
        feature_schema_version=version_info.feature_schema_version,
        model_version=version_info.model_version,
        analyzer_versions=version_info.analyzer_versions,
        **net_info,
    )


@router.get("/scan/{scan_id}/status")
async def get_scan_status(
    scan_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve completion status for Deep Path analysis."""
    result = await db.execute(
        select(Scan).where(Scan.id == scan_id, Scan.user_id == current_user.id)
    )
    scan = result.scalars().first()
    if not scan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan not found.")
    
    return {
        "scan_id": scan.id,
        "is_deep_path_complete": scan.is_deep_path_complete,
        "current_score": scan.risk_score,
        "status": scan.status,
        "severity": scan.severity
    }


@router.get("/scan/{scan_id}/explain")
async def get_detailed_explainability(
    scan_id: int,
    level: int = Query(default=2, ge=1, le=3),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get detailed Level 2 (Feature Importance) or Level 3 (SHAP force values) explainability metrics.
    Level 3 is gated strictly to Security Officers or Administrators.
    """
    result = await db.execute(
        select(Scan).where(Scan.id == scan_id, Scan.user_id == current_user.id)
    )
    scan = result.scalars().first()
    if not scan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan not found.")

    # Gate Level 3 explainability to admin roles
    if level == 3 and current_user.role not in ("admin", "officer"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Level 3 (SHAP/LIME) parameters are restricted to security managers."
        )

    # For development/diagnostic stubs, reconstruct results to feed pipeline
    # In production, these are loaded from S3/MinIO
    orchestrator = AnalysisOrchestrator()
    results = await orchestrator.engine.run(scan.url, scan.domain)

    if level == 2:
        return {
            "level": 2,
            "explainability_type": "Native Feature Importance",
            "feature_importance": orchestrator.explainer.compute_native_importance(results)
        }
    else:
        return {
            "level": 3,
            "explainability_type": "SHAP/LIME Force Plot",
            "shap_analysis": orchestrator.explainer.compute_shap_values(results)
        }


@router.get("/results/{scan_id}", response_model=ScanResponse)
async def get_scan_result(
    scan_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve a detailed scan report by scan ID."""
    result = await db.execute(
        select(Scan).where(Scan.id == scan_id, Scan.user_id == current_user.id)
    )
    scan: Scan | None = result.scalars().first()
    if not scan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan not found.")

    # Reconstruct results dynamically to populate feature importance and flags
    orchestrator = AnalysisOrchestrator()
    results = await orchestrator.engine.run(
        scan.url,
        scan.domain,
        path="fast" if not scan.is_deep_path_complete else None
    )

    def get_analyzer_status(r: AnalyzerResult, dom: str) -> str:
        if is_synthetic_domain(dom) and r.analyzer_name != "url_analyzer":
            return "⏭ Synthetic Domain"
        elif r.error:
            if "timeout" in r.error.lower():
                return "❌ Timeout"
            elif "skipped" in r.error.lower() or "dns resolution failed" in r.error.lower():
                return "⏭ Skipped"
            else:
                return "❌ Failed"
        return "✅ Completed"

    feature_importance = [
        FeatureImportance(
            name=r.analyzer_name.replace("_", " ").title(),
            weight=r.weight,
            score=r.score,
            impact=round(r.weight * r.score / 100, 4),
            flags=r.flags,
            status=get_analyzer_status(r, scan.domain)
        )
        for r in results
    ]
    flags = [flag for r in results for flag in r.flags]

    return ScanResponse(
        scan_id=scan.id,
        url=scan.url,
        domain=scan.domain,
        risk_score=scan.risk_score,
        status=scan.status,
        severity=scan.severity,
        confidence=scan.confidence,
        ai_explanation=scan.ai_explanation,
        feature_importance=feature_importance,
        flags=flags,
        recommendations=_recommender.compute(scan.severity, flags),
        scanned_at=scan.scanned_at,
        is_deep_path_complete=scan.is_deep_path_complete,
        fast_path_score=scan.fast_path_score,
        fast_path_duration_ms=scan.fast_path_duration_ms,
        deep_path_duration_ms=scan.deep_path_duration_ms,
        pipeline_version=scan.pipeline_version,
        feature_schema_version=scan.feature_schema_version,
        model_version=scan.model_version,
        ip_address=scan.ip_address,
        location=scan.location,
        registrar=scan.registrar,
        domain_age=scan.domain_age,
        ssl_status=scan.ssl_status,
        ssl_issuer=scan.ssl_issuer,
    )


@router.get("/history", response_model=ScanHistoryResponse)
async def get_scan_history(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return paginated scan history for the current user."""
    offset = (page - 1) * page_size

    count_result = await db.execute(
        select(func.count(Scan.id)).where(Scan.user_id == current_user.id)
    )
    total = count_result.scalar_one()

    rows = await db.execute(
        select(Scan)
        .where(Scan.user_id == current_user.id)
        .order_by(Scan.scanned_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    scans = rows.scalars().all()

    return ScanHistoryResponse(
        items=[
            ScanHistoryItem(
                scan_id=s.id,
                url=s.url,
                domain=s.domain,
                risk_score=s.risk_score,
                status=s.status,
                severity=s.severity,
                scanned_at=s.scanned_at,
            )
            for s in scans
        ],
        total=total,
        page=page,
        page_size=page_size,
    )
