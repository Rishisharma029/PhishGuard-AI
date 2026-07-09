import numpy as np
from app.features.scanner.analysis.base import BaseAnalyzer, AnalyzerResult
from app.features.scanner.analysis.registry import AnalyzerRegistry
from app.features.scanner.ml.model_store import ModelStore

# Import other analyzers to extract features
from app.features.scanner.analysis.url_analyzer import URLAnalyzer
from app.features.scanner.analysis.domain_analyzer import DomainAnalyzer
from app.features.scanner.analysis.dns_analyzer import DNSAnalyzer
from app.features.scanner.analysis.ssl_analyzer import SSLAnalyzer

@AnalyzerRegistry.register
class MLAnalyzer(BaseAnalyzer):
    """
    ML-based classification using a pre-trained Logistic Regression baseline model.
    Runs in the Deep Path, extracting and consolidating features from Fast Path layers.
    """
    name = "ml_analyzer"
    default_weight = 0.10
    cost_class = "expensive"
    timeout_seconds = 4.0
    path = "deep"

    FEATURE_KEYS = [
        "url.length", "url.entropy", "url.digit_ratio", "url.symbol_count", "url.subdomain_depth",
        "url.is_ip", "url.has_port", "url.tld_suspicious", "url.keyword_count",
        "domain.length", "domain.entropy", "domain.hyphen_count", "domain.digit_ratio",
        "domain.brand_impersonation", "domain.typosquatting",
        "dns.starts_with_digit", "dns.excessive_hyphens", "dns.free_dns_provider", "dns.short_sld", "dns.numeric_heavy",
        "ssl.is_https", "ssl.non_standard_port"
    ]

    async def analyze(self, url: str, domain: str, cache_client=None) -> AnalyzerResult:
        flags = []

        # 1. Run Fast Path analyzers locally to extract the feature vector
        url_res = await URLAnalyzer().analyze(url, domain, cache_client)
        dom_res = await DomainAnalyzer().analyze(url, domain, cache_client)
        dns_res = await DNSAnalyzer().analyze(url, domain, cache_client)
        ssl_res = await SSLAnalyzer().analyze(url, domain, cache_client)

        # 2. Consolidate features into an ordered flat list
        feat_dict = {}
        feat_dict.update(url_res.feature_vector)
        feat_dict.update(dom_res.feature_vector)
        feat_dict.update(dns_res.feature_vector)
        feat_dict.update(ssl_res.feature_vector)

        # Map boolean/none to numbers for ML input
        X_vec = []
        for key in self.FEATURE_KEYS:
            val = feat_dict.get(key, 0)
            if val is None:
                val = 0.0
            elif isinstance(val, bool):
                val = 1.0 if val else 0.0
            X_vec.append(float(val))

        # 3. Load model and predict
        model = ModelStore.load()
        model_version = "lr-v1.0"
        
        if model:
            try:
                # Run prediction probability
                prob = model.predict_proba([X_vec])[0][1] # Probability of class 1 (phishing)
                score = round(prob * 100, 2)
            except Exception as e:
                score = self._fallback_score(feat_dict)
                flags.append(f"ML Inference error: {e}. Using fallback heuristic.")
        else:
            score = self._fallback_score(feat_dict)
            flags.append("LR baseline model file not found. Using fallback heuristic.")

        # Flag triggers
        if score > 70:
            flags.append(f"AI classifier flagged domain with high probability ({score}%)")
        elif score > 35:
            flags.append(f"AI classifier flagged domain with moderate probability ({score}%)")

        explanation = (
            f"AI classification engine predicts a {score}% likelihood of phishing. "
            f"Model version: {model_version}."
        )

        feature_vector = {
            "ml.score": score / 100.0,
            "ml.model_version": model_version,
        }

        return AnalyzerResult(
            analyzer_name=self.name,
            score=score,
            weight=self.default_weight,
            flags=flags,
            explanation=explanation,
            feature_vector=feature_vector,
        )

    def _fallback_score(self, feat_dict: dict) -> float:
        """Simple fallback scoring if ML model pickle isn't found."""
        weights = {
            "domain.brand_impersonation": 30.0,
            "domain.typosquatting": 30.0,
            "dns.free_dns_provider": 20.0,
            "ssl.is_https": -25.0, # HTTPS lowers score
            "url.tld_suspicious": 15.0,
            "url.keyword_count": 10.0,
        }
        score = 20.0 # base score
        for key, weight in weights.items():
            val = feat_dict.get(key, 0)
            if val:
                score += weight
        return min(max(round(score, 2), 0.0), 100.0)
