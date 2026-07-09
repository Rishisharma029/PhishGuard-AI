from typing import List, Dict, Type, Optional
from app.features.scanner.analysis.base import BaseAnalyzer, AnalyzerResult
from loguru import logger


class AnalyzerRegistry:
    """
    Central registry for the pluggable analysis engine.
    
    New analyzers only need to implement BaseAnalyzer and call
    AnalyzerRegistry.register(MyAnalyzer) — no other wiring required.
    The engine will automatically discover and execute them.
    """

    _registry: Dict[str, Type[BaseAnalyzer]] = {}

    @classmethod
    def register(cls, analyzer_class: Type[BaseAnalyzer]) -> Type[BaseAnalyzer]:
        """Register an analyzer class. Can be used as a decorator."""
        instance = analyzer_class()
        cls._registry[instance.name] = analyzer_class
        logger.debug(f"[AnalyzerRegistry] Registered analyzer: '{instance.name}'")
        return analyzer_class

    @classmethod
    def get_all(cls) -> List[BaseAnalyzer]:
        """Return instantiated instances of all registered analyzers."""
        return [cls() for cls in cls._registry.values()]

    @classmethod
    def get(cls, name: str) -> BaseAnalyzer | None:
        """Retrieve a specific analyzer by its name."""
        klass = cls._registry.get(name)
        return klass() if klass else None


class AnalysisEngine:
    """
    Orchestrates all registered analyzers against a target URL.
    
    Runs chosen analyzers concurrently, collects results, and returns the
    full list of AnalyzerResult objects for the risk pipeline to consume.
    """

    async def run(
        self, 
        url: str, 
        domain: str, 
        path: Optional[str] = None, 
        cache_client=None
    ) -> List[AnalyzerResult]:
        import asyncio
        import time
        
        all_analyzers = AnalyzerRegistry.get_all()
        if path:
            analyzers = [a for a in all_analyzers if a.path == path]
        else:
            analyzers = all_analyzers

        if not analyzers:
            logger.warning(f"[AnalysisEngine] No analyzers registered for path: {path}")
            return []

        # Check for synthetic test domain (.example, .test, .invalid, .localhost)
        def is_synthetic_domain(dom: str) -> bool:
            dom_lower = dom.lower()
            return (
                dom_lower == "localhost" or
                dom_lower.endswith((".example", ".test", ".invalid", ".localhost"))
            )
        
        synthetic = is_synthetic_domain(domain)

        async def _run_timed(analyzer: BaseAnalyzer) -> AnalyzerResult:
            start_time = time.perf_counter()
            if synthetic and analyzer.name != "url_analyzer":
                # Return standard skipped result for synthetic domains
                feat_dict = {}
                if analyzer.name == "dns_analyzer":
                    feat_dict = {
                        "dns.resolved": False, "dns.ip_address": "status = skipped", "dns.ip_count": 0,
                        "dns.has_mx": False, "dns.has_spf": False, "dns.has_dmarc": False,
                        "dns.free_dns_provider": False, "dns.short_sld": False, "dns.numeric_heavy": False,
                        "dns.error": "Synthetic domain - skipped"
                    }
                elif analyzer.name == "ssl_analyzer":
                    feat_dict = {
                        "ssl.is_https": url.lower().startswith("https://"), "ssl.status": "status = skipped",
                        "ssl.issuer": "status = skipped", "ssl.non_standard_port": False, "ssl.error": "Synthetic domain - skipped"
                    }
                elif analyzer.name == "domain_analyzer":
                    feat_dict = {
                        "domain.length": len(domain), "domain.entropy": 0.0, "domain.hyphen_count": domain.count("-"),
                        "domain.digit_ratio": 0.0, "domain.brand_impersonation": False, "domain.typosquatting": False,
                        "domain.age_days": "status = skipped", "domain.registrar": "status = skipped", "domain.rdap_error": "Synthetic domain - skipped"
                    }
                elif analyzer.name == "html_analyzer":
                    feat_dict = {
                        "html.has_login": False, "html.has_password": False, "html.iframe_count": 0,
                        "html.external_scripts": 0, "html.suspicious_forms": 0, "html.meta_refresh": False, "html.error": "Synthetic domain - skipped"
                    }
                elif analyzer.name == "javascript_analyzer":
                    feat_dict = {
                        "js.eval_count": 0, "js.function_count": 0, "js.obfuscated": False,
                        "js.dynamic_iframe": False, "js.error": "Synthetic domain - skipped"
                    }
                elif analyzer.name == "redirect_analyzer":
                    feat_dict = {
                        "redirect.count": 0, "redirect.final_destination": url, "redirect.cross_domain": False, "redirect.error": "Synthetic domain - skipped"
                    }
                elif analyzer.name == "ml_analyzer":
                    feat_dict = {
                        "ml.score": 0.0, "ml.model_version": "lr-v1.0"
                    }
                
                return AnalyzerResult(
                    analyzer_name=analyzer.name,
                    score=0.0,
                    weight=analyzer.default_weight,
                    flags=["Synthetic test domain — network checks skipped"],
                    explanation="Synthetic test domain — network checks skipped",
                    feature_vector=feat_dict,
                    error="Synthetic domain - skipped",
                    duration_ms=0.0
                )

            try:
                # Enforce execution timeout per analyzer
                res = await asyncio.wait_for(
                    analyzer.analyze(url, domain, cache_client),
                    timeout=analyzer.timeout_seconds
                )
                res.duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
                return res
            except asyncio.TimeoutError:
                duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
                logger.error(f"[AnalysisEngine] Analyzer '{analyzer.name}' timed out after {analyzer.timeout_seconds}s")
                return AnalyzerResult(
                    analyzer_name=analyzer.name,
                    score=0.0,
                    weight=analyzer.default_weight,
                    duration_ms=duration_ms,
                    error=f"Timeout of {analyzer.timeout_seconds}s exceeded"
                )
            except Exception as e:
                duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
                logger.error(f"[AnalysisEngine] Analyzer '{analyzer.name}' raised: {e}")
                return AnalyzerResult(
                    analyzer_name=analyzer.name,
                    score=0.0,
                    weight=analyzer.default_weight,
                    duration_ms=duration_ms,
                    error=str(e)
                )

        tasks = [_run_timed(a) for a in analyzers]
        results: List[AnalyzerResult] = await asyncio.gather(*tasks)
        return results
