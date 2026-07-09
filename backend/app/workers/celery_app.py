from celery import Celery
from app.core.config import settings

# ── Celery Application ────────────────────────────────────────────────────────

celery_app = Celery(
    "phishguard",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=[
        "app.workers.tasks.scanner_tasks",
        "app.workers.tasks.report_tasks",
        "app.workers.tasks.threat_feed_tasks",
    ]
)

# ── Queue Definitions ─────────────────────────────────────────────────────────

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,

    # Priority queue routing
    task_routes={
        "app.workers.tasks.scanner_tasks.*": {"queue": "high_priority"},
        "app.workers.tasks.report_tasks.*":  {"queue": "medium_priority"},
        "app.workers.tasks.threat_feed_tasks.*": {"queue": "low_priority"},
    },

    # Define the three queues
    task_queues={
        "high_priority":   {"exchange": "high_priority",   "routing_key": "high"},
        "medium_priority": {"exchange": "medium_priority", "routing_key": "medium"},
        "low_priority":    {"exchange": "low_priority",    "routing_key": "low"},
    },

    # Workers will acknowledge tasks only after successful completion
    task_acks_late=True,
    worker_prefetch_multiplier=1,
)
