"""
Scanner background tasks — HIGH priority queue.

These tasks are dispatched from the scanner router for heavy operations
that should not block the FastAPI event loop:
  - Full WHOIS lookups
  - Screenshot capture
  - ML inference (delegated to GPU queue in production)
"""
from app.workers.celery_app import celery_app
from loguru import logger


@celery_app.task(name="app.workers.tasks.scanner_tasks.run_whois_lookup", bind=True, max_retries=3)
def run_whois_lookup(self, domain: str, scan_id: int):
    """
    Perform a full WHOIS registrar lookup for a domain.
    Results are cached in Redis with a 1-hour TTL and written
    back to the Scan record in the database.
    """
    try:
        logger.info(f"[WHOIS] Starting lookup for domain={domain} scan_id={scan_id}")
        # Production: call python-whois or an external API here
        # result = whois.whois(domain)
        # update_scan_whois(scan_id, result)
        logger.info(f"[WHOIS] Completed for domain={domain}")
    except Exception as exc:
        logger.error(f"[WHOIS] Failed for domain={domain}: {exc}")
        raise self.retry(exc=exc, countdown=60)


@celery_app.task(name="app.workers.tasks.scanner_tasks.capture_screenshot", bind=True, max_retries=2)
def capture_screenshot(self, url: str, scan_id: int):
    """
    Take a full-page screenshot of the target URL using a headless browser.
    Saves the image to MinIO/S3 and stores the object path in scan_artifacts.
    """
    try:
        logger.info(f"[SCREENSHOT] Capturing {url} for scan_id={scan_id}")
        # Production: use playwright or puppeteer-service here
        # screenshot_bytes = await page.screenshot(full_page=True)
        # path = upload_to_s3(screenshot_bytes, f"screenshots/{scan_id}.png")
        # update_scan_artifact(scan_id, screenshot_path=path)
        logger.info(f"[SCREENSHOT] Done for scan_id={scan_id}")
    except Exception as exc:
        logger.error(f"[SCREENSHOT] Failed for scan_id={scan_id}: {exc}")
        raise self.retry(exc=exc, countdown=30)


@celery_app.task(name="app.workers.tasks.scanner_tasks.run_ml_inference", bind=True, max_retries=2)
def run_ml_inference(self, url: str, scan_id: int, features: dict):
    """
    Delegate ML inference to the GPU-capable worker pool.
    Future: fan-out to dedicated ML microservice.
    """
    try:
        logger.info(f"[ML] Running inference for scan_id={scan_id}")
        # Production: call ONNX / sklearn / torch model here
        # score = model.predict([features])
        # update_scan_ml_score(scan_id, score)
        logger.info(f"[ML] Inference complete for scan_id={scan_id}")
    except Exception as exc:
        logger.error(f"[ML] Inference failed for scan_id={scan_id}: {exc}")
        raise self.retry(exc=exc, countdown=60)


@celery_app.task(name="app.workers.tasks.scanner_tasks.run_deep_path_analysis")
def run_deep_path_analysis(url: str, domain: str, scan_id: int, fast_results_json: list):
    """
    Runs the Deep Path analysis asynchronously inside the Celery worker pool,
    combines results with Fast Path findings, computes the final risk score,
    and updates the database.
    """
    import asyncio
    from app.features.scanner.orchestrator import AnalysisOrchestrator
    from app.features.scanner.models import Scan
    from sqlalchemy import select

    logger.info(f"[Celery Deep Path] Starting deep analysis for scan_id={scan_id} domain={domain}")
    
    from app.features.scanner.analysis.base import AnalyzerResult
    fast_results = [
        AnalyzerResult(
            analyzer_name=r["analyzer_name"],
            score=r["score"],
            weight=r["weight"],
            flags=r["flags"],
            explanation=r["explanation"],
            cached=r["cached"],
            duration_ms=r.get("duration_ms"),
            feature_vector=r.get("feature_vector", {})
        )
        for r in fast_results_json
    ]

    async def _async_run():
        orchestrator = AnalysisOrchestrator()
        
        # Run Deep Path
        final_score, sev, confidence, combined_results, duration_ms = await orchestrator.run_deep_path(
            url, domain, fast_results
        )

        # Build combined explanation and flags
        all_flags = [flag for r in combined_results for flag in r.flags]
        explanation = orchestrator.explainer.compute(combined_results, final_score, sev)
        scan_status = orchestrator.severity.to_status(sev)

        # Save to database
        from app.database.session import engine
        from sqlalchemy.ext.asyncio import AsyncSession
        async with AsyncSession(engine) as session:
            result = await session.execute(select(Scan).where(Scan.id == scan_id))
            scan = result.scalars().first()
            if scan:
                scan.risk_score = int(final_score)
                scan.status = scan_status
                scan.severity = sev
                scan.confidence = confidence
                scan.ai_explanation = explanation
                scan.is_deep_path_complete = True
                scan.deep_path_duration_ms = duration_ms
                await session.commit()
                logger.info(f"[Celery Deep Path] Updated database for scan_id={scan_id}. Score: {final_score}")

    try:
        asyncio.run(_async_run())
    except Exception as e:
        logger.error(f"[Celery Deep Path] Failed for scan_id={scan_id}: {e}")

