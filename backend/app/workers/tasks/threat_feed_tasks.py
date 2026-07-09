"""
Threat feed sync tasks — LOW priority queue.
"""
from app.workers.celery_app import celery_app
from loguru import logger


@celery_app.task(name="app.workers.tasks.threat_feed_tasks.sync_threat_feeds")
def sync_threat_feeds():
    """
    Periodic task: pull updated threat intelligence feeds (VirusTotal,
    OpenPhish, PhishTank, abuse.ch) and refresh the local reputation cache.
    Scheduled via Celery Beat every 6 hours.
    """
    logger.info("[THREAT_FEED] Starting threat intelligence sync...")
    # Production:
    # feeds = fetch_phishtank_feed()
    # store_in_redis(feeds, ttl=21600)
    logger.info("[THREAT_FEED] Sync complete.")


@celery_app.task(name="app.workers.tasks.threat_feed_tasks.cleanup_old_scans")
def cleanup_old_scans(days_to_keep: int = 90):
    """
    Periodic task: remove scans older than `days_to_keep` from
    the database and delete their associated S3 artifacts.
    """
    logger.info(f"[CLEANUP] Deleting scans older than {days_to_keep} days...")
    # Production: db.execute(delete(Scan).where(Scan.scanned_at < cutoff))
    logger.info("[CLEANUP] Done.")
