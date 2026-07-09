from pydantic import BaseModel, HttpUrl
from typing import List, Optional
from datetime import datetime


# ── Request Schemas ───────────────────────────────────────────────────────────

class ScanRequest(BaseModel):
    url: str  # Full URL to scan


# ── Feature Importance ────────────────────────────────────────────────────────

class FeatureImportance(BaseModel):
    name: str         # Human-readable analyzer name
    weight: float     # Weight contribution (0.0–1.0)
    score: float      # Score from this analyzer (0–100)
    impact: float     # Normalised impact = weight * score / 100
    flags: List[str]  # Triggered flags from this analyzer
    status: str = "✅ Completed"


# ── Full Scan Response ────────────────────────────────────────────────────────

class ScanResponse(BaseModel):
    scan_id: int
    url: str
    domain: str
    risk_score: float
    status: str              # safe | warning | phishing
    severity: str            # Safe | Low | Medium | High | Critical
    confidence: str          # Low | Moderate | High | Very High
    ip_address: str
    location: str
    registrar: str
    domain_age: str
    ssl_status: str          # Valid | None | Expired | Suspicious
    ssl_issuer: str
    ai_explanation: str
    feature_importance: List[FeatureImportance]
    flags: List[str]
    recommendations: List[str]
    scanned_at: datetime
    
    # Execution track & version metrics
    is_deep_path_complete: bool = False
    fast_path_score: float = 0.0
    fast_path_duration_ms: float = 0.0
    deep_path_duration_ms: float = 0.0
    pipeline_version: str = "1.1.0"
    feature_schema_version: int = 1
    model_version: str = "lr-v1.0"
    analyzer_versions: Optional[dict] = None

    model_config = {"from_attributes": True}


# ── History List Item ─────────────────────────────────────────────────────────

class ScanHistoryItem(BaseModel):
    scan_id: int
    url: str
    domain: str
    risk_score: float
    status: str
    severity: str
    scanned_at: datetime

    model_config = {"from_attributes": True}


# ── Paginated History Response ────────────────────────────────────────────────

class ScanHistoryResponse(BaseModel):
    items: List[ScanHistoryItem]
    total: int
    page: int
    page_size: int
