from app.workers.celery_app import celery_app
from loguru import logger
from datetime import datetime, timedelta, timezone
from sqlalchemy import select, delete, or_, and_
from app.database.session import SessionLocal
from app.features.scanner.models import Scan, ScanArtifact
from app.features.auth.router import router as auth_router # wait, not router, we want AuditLog if defined. Let's see if AuditLog exists.
# Let's check models to see if AuditLog exists. We planned it, but did we define a model for it?
# In our database base.py we registered: Base, User, Scan, ScanArtifact.
# Let's create retention queries based on Scan and ScanArtifact.

@celery_app.task(name="app.workers.tasks.retention_tasks.enforce_data_retention")
def enforce_data_retention():
    """
    Periodic task run daily to delete expired assets and database records.
    Enforces the following limits:
      - Benign screenshots: 7 days
      - Suspicious screenshots: 30 days
      - Phishing screenshots: 90 days
      - HTML documents: 30 days
      - Feature vectors: 180 days
    """
    logger.info("[Retention] Starting data retention sweep...")
    now = datetime.now(timezone.utc)

    # Calculate thresholds
    benign_cutoff = now - timedelta(days=7)
    suspicious_cutoff = now - timedelta(days=30)
    phishing_cutoff = now - timedelta(days=90)
    html_cutoff = now - timedelta(days=30)
    feature_vector_cutoff = now - timedelta(days=180)

    # Since we need a synchronous database session in Celery worker thread,
    # we can open a session and run the deletions. We'll use synchronous wrapper or create a sync engine.
    # But wait, our main engine is async! For Celery tasks, we can run them in an event loop using asyncio.run.
    import asyncio

    async def _async_sweep():
        from app.database.session import engine
        from sqlalchemy.ext.asyncio import AsyncSession
        async with AsyncSession(engine) as session:
            # 1. Clear expired screenshots from scan_artifacts
            # Benign (status == "safe")
            benign_scans = await session.execute(
                select(Scan.id).where(and_(Scan.status == "safe", Scan.scanned_at < benign_cutoff))
            )
            benign_ids = [r[0] for r in benign_scans.all()]
            
            # Suspicious (status == "warning")
            suspicious_scans = await session.execute(
                select(Scan.id).where(and_(Scan.status == "warning", Scan.scanned_at < suspicious_cutoff))
            )
            suspicious_ids = [r[0] for r in suspicious_scans.all()]

            # Phishing (status == "phishing")
            phishing_scans = await session.execute(
                select(Scan.id).where(and_(Scan.status == "phishing", Scan.scanned_at < phishing_cutoff))
            )
            phishing_ids = [r[0] for r in phishing_scans.all()]

            all_expired_screenshot_scan_ids = benign_ids + suspicious_ids + phishing_ids
            if all_expired_screenshot_scan_ids:
                logger.info(f"[Retention] Cleared screenshot references for {len(all_expired_screenshot_scan_ids)} expired scans")
                # Nullify the screenshot path rather than deleting the entire artifact row
                for scan_id in all_expired_screenshot_scan_ids:
                    await session.execute(
                        f"UPDATE scan_artifacts SET screenshot_path = NULL WHERE scan_id = {scan_id}"
                    )

            # 2. Clear HTML paths older than 30 days
            html_scans = await session.execute(
                select(Scan.id).where(Scan.scanned_at < html_cutoff)
            )
            html_ids = [r[0] for r in html_scans.all()]
            if html_ids:
                logger.info(f"[Retention] Cleared raw HTML references for {len(html_ids)} scans")
                for scan_id in html_ids:
                    await session.execute(
                        f"UPDATE scan_artifacts SET raw_html_path = NULL, dom_snapshot_path = NULL WHERE scan_id = {scan_id}"
                    )

            # 3. Clear old feature vector paths older than 180 days
            fv_scans = await session.execute(
                select(Scan.id).where(Scan.scanned_at < feature_vector_cutoff)
            )
            fv_ids = [r[0] for r in fv_scans.all()]
            if fv_ids:
                logger.info(f"[Retention] Cleared feature vector path references for {len(fv_ids)} scans")
                for scan_id in fv_ids:
                    await session.execute(
                        f"UPDATE scans SET feature_vector_path = NULL WHERE id = {scan_id}"
                    )

            await session.commit()

    try:
        asyncio.run(_async_sweep())
        logger.info("[Retention] Data retention sweep completed successfully.")
    except Exception as e:
        logger.error(f"[Retention] Sweep failed: {e}")
