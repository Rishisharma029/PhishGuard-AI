from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import List, Optional, Dict, Any

@dataclass
class AnalyzerResult:
    """
    Standardized output from every analyzer.
    
    - analyzer_name: Identifier for this analyzer.
    - score:         Threat contribution score (0–100). Higher = more suspicious.
    - weight:        Relative influence of this analyzer in the final risk score.
    - flags:         Human-readable threat indicators triggered.
    - explanation:   Brief AI-style narrative for this analyzer's verdict.
    - cached:        Whether this result was served from cache.
    - duration_ms:   Time taken in milliseconds to execute this analyzer.
    - feature_vector: Dotted feature registry name mapping to extracted metric value.
    """
    analyzer_name: str
    score: float                         # 0-100
    weight: float                        # 0.0-1.0
    flags: List[str] = field(default_factory=list)
    explanation: str = ""
    cached: bool = False
    duration_ms: Optional[float] = None
    feature_vector: Dict[str, Any] = field(default_factory=dict)
    error: Optional[str] = None


class BaseAnalyzer(ABC):
    """
    Abstract interface that every analyzer must implement.
    
    Contains cost classification and pipeline paths (fast/deep) for adaptive execution.
    """

    name: str
    default_weight: float = 0.1
    cost_class: str = "cheap"             # cheap | medium | expensive | very_expensive
    timeout_seconds: float = 2.0
    path: str = "fast"                    # fast | deep

    @abstractmethod
    async def analyze(self, url: str, domain: str, cache_client=None) -> AnalyzerResult:
        """
        Run the analysis for this analyzer.

        Args:
            url:          Full URL being scanned.
            domain:       Extracted domain from the URL.
            cache_client: Optional Redis client for caching.

        Returns:
            AnalyzerResult with score, flags, and explanation.
        """
        ...

