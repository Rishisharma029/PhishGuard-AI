from sqlalchemy import String, Integer, DateTime, ForeignKey, Text, Boolean, Float
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import datetime, timezone
from app.database.base_class import Base
from typing import Optional

class Scan(Base):
    __tablename__ = "scans"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, autoincrement=True)
    url: Mapped[str] = mapped_column(String(2048), nullable=False)
    domain: Mapped[str] = mapped_column(String(253), index=True, nullable=False)
    risk_score: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(50), nullable=False) # safe, warning, phishing
    severity: Mapped[str] = mapped_column(String(50), nullable=False) # Safe, Low, Medium, High, Critical
    confidence: Mapped[str] = mapped_column(String(50), nullable=False) # Very High, High, Moderate, Low
    ip_address: Mapped[str] = mapped_column(String(45), nullable=False)
    location: Mapped[str] = mapped_column(String(100), nullable=False)
    registrar: Mapped[str] = mapped_column(String(255), nullable=False)
    domain_age: Mapped[str] = mapped_column(String(100), nullable=False)
    ssl_status: Mapped[str] = mapped_column(String(50), nullable=False) # Valid, None, Expired, Suspicious
    ssl_issuer: Mapped[str] = mapped_column(String(255), nullable=False)
    ai_explanation: Mapped[str] = mapped_column(Text, nullable=False)
    scanned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    # ── Two-Track & Explainability Architecture Updates ────────────────────────
    pipeline_version: Mapped[str] = mapped_column(String(20), default="1.1.0", nullable=False)
    feature_schema_version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    model_version: Mapped[str] = mapped_column(String(50), default="lr-v1.0", nullable=False)
    is_deep_path_complete: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    feature_vector_path: Mapped[Optional[str]] = mapped_column(String(1024), nullable=True)
    fast_path_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    fast_path_duration_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    deep_path_duration_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    
    user_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    user = relationship("User", back_populates="scans")
    artifact = relationship("ScanArtifact", back_populates="scan", uselist=False, cascade="all, delete-orphan")


class ScanArtifact(Base):
    __tablename__ = "scan_artifacts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, autoincrement=True)
    scan_id: Mapped[int] = mapped_column(Integer, ForeignKey("scans.id", ondelete="CASCADE"), unique=True, nullable=False)
    
    # Store S3/MinIO paths instead of heavy database blobs
    screenshot_path: Mapped[Optional[str]] = mapped_column(String(1024), nullable=True)
    raw_html_path: Mapped[Optional[str]] = mapped_column(String(1024), nullable=True)
    dom_snapshot_path: Mapped[Optional[str]] = mapped_column(String(1024), nullable=True)
    net_capture_path: Mapped[Optional[str]] = mapped_column(String(1024), nullable=True)

    # Relationships
    scan = relationship("Scan", back_populates="artifact")
