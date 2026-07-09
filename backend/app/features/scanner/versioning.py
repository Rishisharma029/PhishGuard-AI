"""
Versioning — Pipeline version metadata embedded in every scan result.

Every scan records exactly which versions of the pipeline, feature schema,
model, and individual analyzers produced it. This makes results fully
reproducible and makes model/feature drift visible over time.
"""
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Dict


# Bump these constants when making breaking changes to the corresponding layer.
PIPELINE_VERSION       = "1.1.0"   # Orchestrator + risk pipeline version
FEATURE_SCHEMA_VERSION = 1         # FeatureRegistry schema version (int)
DEFAULT_MODEL_VERSION  = "lr-v1.0" # Active ML model tag

# Versions of each individual analyzer (bump on logic changes)
ANALYZER_VERSIONS: Dict[str, str] = {
    "url_analyzer":        "1.0.0",
    "domain_analyzer":     "1.0.0",
    "dns_analyzer":        "1.0.0",
    "ssl_analyzer":        "1.0.0",
    "html_analyzer":       "1.0.0",
    "javascript_analyzer": "1.0.0",
    "redirect_analyzer":   "1.0.0",
    "ml_analyzer":         "1.0.0",
}


@dataclass
class PipelineVersion:
    """
    Full version snapshot captured at scan time.
    Stored in the scan record and returned in every API response.
    """
    pipeline_version:       str            = PIPELINE_VERSION
    feature_schema_version: int            = FEATURE_SCHEMA_VERSION
    model_version:          str            = DEFAULT_MODEL_VERSION
    analyzer_versions:      Dict[str, str] = field(default_factory=lambda: dict(ANALYZER_VERSIONS))
    inference_timestamp:    str            = field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )

    def to_dict(self) -> dict:
        return {
            "pipeline_version":       self.pipeline_version,
            "feature_schema_version": self.feature_schema_version,
            "model_version":          self.model_version,
            "analyzer_versions":      self.analyzer_versions,
            "inference_timestamp":    self.inference_timestamp,
        }
