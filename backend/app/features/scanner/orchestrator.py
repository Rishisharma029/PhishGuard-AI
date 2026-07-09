import asyncio
import time
from typing import List, Dict, Any, Tuple
from loguru import logger
from app.features.scanner.analysis.registry import AnalysisEngine
from app.features.scanner.analysis.base import AnalyzerResult
from app.features.scanner.risk_pipeline import (
    RiskEngine, ConfidenceEngine, SeverityEngine,
    RecommendationEngine, ExplainabilityEngine
)
from app.features.scanner.versioning import PipelineVersion

class AnalysisOrchestrator:
    """
    Orchestrates the Fast Path and Deep Path execution tracks.
    """

    def __init__(self):
        self.engine = AnalysisEngine()
        self.risk = RiskEngine()
        self.confidence = ConfidenceEngine()
        self.severity = SeverityEngine()
        self.recommender = RecommendationEngine()
        self.explainer = ExplainabilityEngine()

    async def run_fast_path(self, url: str, domain: str, cache_client=None) -> Tuple[float, str, str, List[AnalyzerResult], float]:
        """
        Executes Cheap/Medium analyzers in < 1 second.
        Returns (fast_path_score, severity, confidence, results, duration_ms)
        """
        start = time.perf_counter()
        
        # Run only analyzers registered on the "fast" path
        results = await self.engine.run(url, domain, path="fast", cache_client=cache_client)
        
        fast_path_score = self.risk.compute(results)
        sev = self.severity.compute(fast_path_score)
        confidence = self.confidence.compute(results)
        
        duration_ms = round((time.perf_counter() - start) * 1000, 2)
        logger.info(f"[Orchestrator] Fast Path completed in {duration_ms}ms. Score: {fast_path_score} ({sev})")
        
        return fast_path_score, sev, confidence, results, duration_ms

    async def run_deep_path(self, url: str, domain: str, fast_results: List[AnalyzerResult], cache_client=None) -> Tuple[float, str, str, List[AnalyzerResult], float]:
        """
        Executes Deep analyzers (HTML, JS, Redirect, ML) and consolidates results.
        Returns (final_score, severity, confidence, combined_results, duration_ms)
        """
        start = time.perf_counter()
        
        # Run deep-path analyzers
        deep_results = await self.engine.run(url, domain, path="deep", cache_client=cache_client)
        
        # Consolidate all results (Fast + Deep)
        combined_results = fast_results + deep_results
        
        final_score = self.risk.compute(combined_results)
        sev = self.severity.compute(final_score)
        confidence = self.confidence.compute(combined_results)
        
        duration_ms = round((time.perf_counter() - start) * 1000, 2)
        logger.info(f"[Orchestrator] Deep Path completed in {duration_ms}ms. Final Score: {final_score} ({sev})")
        
        return final_score, sev, confidence, combined_results, duration_ms
