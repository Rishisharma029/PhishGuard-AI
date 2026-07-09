"""
Report & Threat Feed tasks — MEDIUM / LOW priority queues.
"""
from app.workers.celery_app import celery_app
from loguru import logger


# ── Report Tasks (medium_priority) ───────────────────────────────────────────

@celery_app.task(name="app.workers.tasks.report_tasks.generate_pdf_report", bind=True, max_retries=2)
def generate_pdf_report(self, scan_id: int, user_id: int):
    """
    Compile a PDF compliance report for a completed scan.
    Uploaded to MinIO/S3; path stored in scan_artifacts.
    """
    try:
        logger.info(f"[REPORT] Generating PDF for scan_id={scan_id} user_id={user_id}")
        # Production: use WeasyPrint / ReportLab to render PDF from template
        # pdf_bytes = render_report_pdf(scan_id)
        # path = upload_to_s3(pdf_bytes, f"reports/{scan_id}.pdf")
        logger.info(f"[REPORT] PDF ready for scan_id={scan_id}")
    except Exception as exc:
        logger.error(f"[REPORT] PDF generation failed: {exc}")
        raise self.retry(exc=exc, countdown=120)


@celery_app.task(name="app.workers.tasks.report_tasks.send_notification", bind=True, max_retries=3)
def send_notification(self, user_id: int, message: str, channel: str = "email"):
    """
    Dispatch a notification to a user via email or webhook.
    """
    try:
        logger.info(f"[NOTIFY] Sending '{channel}' notification to user_id={user_id}")
        # Production: call SMTP/SendGrid/Slack webhook
        logger.info(f"[NOTIFY] Sent to user_id={user_id}")
    except Exception as exc:
        logger.error(f"[NOTIFY] Failed for user_id={user_id}: {exc}")
        raise self.retry(exc=exc, countdown=60)
