import uuid
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from loguru import logger
from prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST

from app.core.config import settings
from app.features.auth.router import router as auth_router
from app.features.users.router import router as users_router
from app.features.scanner.router import router as scanner_router


# ── Prometheus Metrics ────────────────────────────────────────────────────────

REQUEST_COUNT = Counter(
    "phishguard_http_requests_total",
    "Total HTTP requests",
    ["method", "endpoint", "status_code"]
)
REQUEST_LATENCY = Histogram(
    "phishguard_http_request_duration_seconds",
    "HTTP request latency",
    ["method", "endpoint"]
)


# ── Lifespan (startup / shutdown) ─────────────────────────────────────────────
from app.database.base import Base
from app.database.session import engine

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"🚀 {settings.PROJECT_NAME} starting up...")
    async with engine.begin() as conn:
        logger.info("Initializing database tables...")
        await conn.run_sync(Base.metadata.create_all)
        logger.info("Database tables initialized.")
    yield
    logger.info(f"🔴 {settings.PROJECT_NAME} shutting down.")


# ── Application Factory ───────────────────────────────────────────────────────

def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.PROJECT_NAME,
        description="Production-grade AI-powered phishing detection backend.",
        version="1.0.0",
        docs_url=f"{settings.API_V1_STR}/docs",
        redoc_url=f"{settings.API_V1_STR}/redoc",
        openapi_url=f"{settings.API_V1_STR}/openapi.json",
        lifespan=lifespan,
    )

    # ── CORS ──────────────────────────────────────────────────────────────────
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.BACKEND_CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ── Request ID + Structured Logging + Prometheus ──────────────────────────
    @app.middleware("http")
    async def observability_middleware(request: Request, call_next):
        request_id = str(uuid.uuid4())
        request.state.request_id = request_id
        start = time.perf_counter()

        with logger.contextualize(request_id=request_id):
            logger.info(f"→ {request.method} {request.url.path}")
            response: Response = await call_next(request)
            duration = time.perf_counter() - start

            REQUEST_COUNT.labels(
                method=request.method,
                endpoint=request.url.path,
                status_code=response.status_code
            ).inc()
            REQUEST_LATENCY.labels(
                method=request.method,
                endpoint=request.url.path
            ).observe(duration)

            response.headers["X-Request-ID"] = request_id
            logger.info(
                f"← {response.status_code} {request.url.path} "
                f"({duration * 1000:.1f}ms)"
            )
        return response

    # ── Health / Readiness / Liveness ────────────────────────────────────────
    @app.get("/health", tags=["Observability"])
    async def health():
        return {"status": "ok", "service": settings.PROJECT_NAME}

    @app.get("/ready", tags=["Observability"])
    async def readiness():
        # Production: check DB + Redis connectivity here
        return {"status": "ready"}

    @app.get("/live", tags=["Observability"])
    async def liveness():
        return {"status": "live"}

    @app.get("/metrics", tags=["Observability"])
    async def metrics():
        return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)

    # ── API Routers ───────────────────────────────────────────────────────────
    prefix = settings.API_V1_STR
    app.include_router(auth_router,    prefix=prefix)
    app.include_router(users_router,   prefix=prefix)
    app.include_router(scanner_router, prefix=prefix)

    # ── Global Exception Handler ──────────────────────────────────────────────
    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        request_id = getattr(request.state, "request_id", "unknown")
        logger.error(f"Unhandled exception [{request_id}]: {exc}", exc_info=True)
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "error": "An internal server error occurred.",
                "request_id": request_id,
            }
        )

    return app


app = create_app()
