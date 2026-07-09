"""
Feature Registry — Canonical feature schema shared across all analyzers and the ML layer.

Every feature that PhishGuard AI extracts is declared here exactly once.
Analyzers reference feature names from this registry to populate their
feature_vector output, which the ML layer consumes as a consistent input.

Bumping `schema_version` on a FeatureDefinition signals that downstream
models trained on an older schema may need retraining.
"""
from dataclasses import dataclass, field
from typing import Dict, Literal, Optional


FeatureType  = Literal["int", "float", "bool", "str", "list"]
CostClass    = Literal["cheap", "medium", "expensive", "very_expensive"]
AnalyzerPath = Literal["fast", "deep"]


@dataclass(frozen=True)
class FeatureDefinition:
    name:           str            # Canonical dotted ID, e.g. "url.length"
    type:           FeatureType
    description:    str
    analyzer:       str            # Which analyzer produces this feature
    path:           AnalyzerPath   # "fast" or "deep" pipeline track
    cost_class:     CostClass
    cache_ttl:      int            # Seconds; 0 = do not cache
    nullable:       bool = False   # True if the feature may be absent (e.g. WHOIS unavailable)
    schema_version: int  = 1


class FeatureRegistry:
    """
    Singleton dictionary of all extractable features.

    Usage:
        reg = FeatureRegistry.get()
        feat = reg["url.length"]         # -> FeatureDefinition
        vec  = reg.make_vector(names)    # -> ordered dict of name -> default value
    """

    _registry: Dict[str, FeatureDefinition] = {}

    @classmethod
    def register(cls, *features: FeatureDefinition) -> None:
        for f in features:
            cls._registry[f.name] = f

    @classmethod
    def get(cls) -> Dict[str, FeatureDefinition]:
        return cls._registry

    @classmethod
    def make_vector(cls, names: list[str]) -> Dict[str, None]:
        """Return an ordered dict of {name: None} for a subset of features."""
        return {n: None for n in names if n in cls._registry}

    @classmethod
    def fast_path_names(cls) -> list[str]:
        return [n for n, f in cls._registry.items() if f.path == "fast"]

    @classmethod
    def deep_path_names(cls) -> list[str]:
        return [n for n, f in cls._registry.items() if f.path == "deep"]


# ── URL Features (fast path, cheap) ──────────────────────────────────────────
FeatureRegistry.register(
    FeatureDefinition("url.length",          "int",   "Total character length of the URL",                            "url_analyzer",    "fast", "cheap",    0),
    FeatureDefinition("url.entropy",         "float", "Shannon entropy of the full URL string",                        "url_analyzer",    "fast", "cheap",    0),
    FeatureDefinition("url.digit_ratio",     "float", "Fraction of URL characters that are digits",                   "url_analyzer",    "fast", "cheap",    0),
    FeatureDefinition("url.symbol_count",    "int",   "Count of special characters (-, @, %, ?, =, &)",               "url_analyzer",    "fast", "cheap",    0),
    FeatureDefinition("url.subdomain_depth", "int",   "Number of subdomains (dot count in hostname)",                  "url_analyzer",    "fast", "cheap",    0),
    FeatureDefinition("url.is_ip",           "bool",  "True if the hostname is a raw IP address",                     "url_analyzer",    "fast", "cheap",    0),
    FeatureDefinition("url.has_port",        "bool",  "True if a non-standard port is present",                       "url_analyzer",    "fast", "cheap",    0),
    FeatureDefinition("url.tld_suspicious",  "bool",  "True if the TLD is in the high-risk set (.xyz, .tk, etc.)",    "url_analyzer",    "fast", "cheap",    0),
    FeatureDefinition("url.keyword_count",   "int",   "Count of phishing-related keywords in URL",                    "url_analyzer",    "fast", "cheap",    0),
)

# ── Domain Features (fast path, medium — WHOIS is cached) ────────────────────
FeatureRegistry.register(
    FeatureDefinition("domain.length",          "int",   "Character length of the second-level domain",               "domain_analyzer", "fast", "medium",  86400),
    FeatureDefinition("domain.entropy",         "float", "Shannon entropy of the SLD string",                         "domain_analyzer", "fast", "medium",  86400),
    FeatureDefinition("domain.hyphen_count",    "int",   "Number of hyphens in the SLD",                              "domain_analyzer", "fast", "medium",  86400),
    FeatureDefinition("domain.digit_ratio",     "float", "Fraction of SLD characters that are digits",                "domain_analyzer", "fast", "medium",  86400),
    FeatureDefinition("domain.brand_impersonation", "bool", "True if a known brand name appears in a non-official domain", "domain_analyzer", "fast", "medium", 86400),
    FeatureDefinition("domain.typosquatting",   "bool",  "True if a known typosquatting pattern is detected",         "domain_analyzer", "fast", "medium",  86400),
    FeatureDefinition("domain.age_days",        "int",   "Age of the domain in days (from WHOIS)",                    "domain_analyzer", "fast", "medium",  86400, nullable=True),
)

# ── DNS Features (fast path, medium — cached 1h) ─────────────────────────────
FeatureRegistry.register(
    FeatureDefinition("dns.starts_with_digit",  "bool",  "True if domain starts with a digit",                       "dns_analyzer",    "fast", "medium",  3600),
    FeatureDefinition("dns.excessive_hyphens",  "bool",  "True if domain has 4+ hyphens",                            "dns_analyzer",    "fast", "medium",  3600),
    FeatureDefinition("dns.free_dns_provider",  "bool",  "True if hosted on a free/dynamic DNS provider",            "dns_analyzer",    "fast", "medium",  3600),
    FeatureDefinition("dns.short_sld",          "bool",  "True if second-level domain is under 4 characters",        "dns_analyzer",    "fast", "medium",  3600),
    FeatureDefinition("dns.numeric_heavy",      "bool",  "True if over 50% of the SLD is digits",                    "dns_analyzer",    "fast", "medium",  3600),
)

# ── SSL Features (fast path, medium — cached 1h) ─────────────────────────────
FeatureRegistry.register(
    FeatureDefinition("ssl.is_https",           "bool",  "True if URL uses HTTPS",                                   "ssl_analyzer",    "fast", "medium",  3600),
    FeatureDefinition("ssl.status",             "str",   "SSL status: Valid | None | Expired | Suspicious",          "ssl_analyzer",    "fast", "medium",  3600),
    FeatureDefinition("ssl.issuer",             "str",   "Certificate authority / issuer name",                      "ssl_analyzer",    "fast", "medium",  3600, nullable=True),
    FeatureDefinition("ssl.non_standard_port",  "bool",  "True if a non-standard HTTPS port is used",               "ssl_analyzer",    "fast", "medium",  3600),
)

# ── HTML Features (deep path, expensive) ─────────────────────────────────────
FeatureRegistry.register(
    FeatureDefinition("html.phishing_path",     "bool",  "True if URL path matches known phishing patterns",         "html_analyzer",   "deep", "expensive", 1800),
    FeatureDefinition("html.php_login_form",    "bool",  "True if path contains a .php login-form endpoint",        "html_analyzer",   "deep", "expensive", 1800),
    FeatureDefinition("html.deep_subdomains",   "bool",  "True if subdomain depth > 3",                             "html_analyzer",   "deep", "expensive", 1800),
    FeatureDefinition("html.deep_path",         "bool",  "True if URL path has > 5 directory levels",               "html_analyzer",   "deep", "expensive", 1800),
)

# ── JavaScript Features (deep path, expensive) ───────────────────────────────
FeatureRegistry.register(
    FeatureDefinition("js.obfuscation",         "bool",  "True if obfuscation tokens detected in URL",              "javascript_analyzer", "deep", "expensive", 1800),
    FeatureDefinition("js.long_query",          "bool",  "True if query string exceeds 200 characters",             "javascript_analyzer", "deep", "expensive", 1800),
    FeatureDefinition("js.base64_encoded",      "bool",  "True if base64 encoding patterns detected in URL",        "javascript_analyzer", "deep", "expensive", 1800),
)

# ── Redirect Features (deep path, expensive) ─────────────────────────────────
FeatureRegistry.register(
    FeatureDefinition("redirect.open_redirect", "bool",  "True if open-redirect query parameters found",            "redirect_analyzer", "deep", "expensive", 1800),
    FeatureDefinition("redirect.encoded_url",   "bool",  "True if percent-encoded URL characters detected",         "redirect_analyzer", "deep", "expensive", 1800),
    FeatureDefinition("redirect.nested_http",   "bool",  "True if multiple http:// found (URL-in-URL)",             "redirect_analyzer", "deep", "expensive", 1800),
    FeatureDefinition("redirect.path_anomaly",  "bool",  "True if path traversal or double-slash patterns found",   "redirect_analyzer", "deep", "expensive", 1800),
)

# ── ML Features (deep path, very expensive) ──────────────────────────────────
FeatureRegistry.register(
    FeatureDefinition("ml.score",               "float", "Raw Logistic Regression phishing probability (0-1)",      "ml_analyzer",     "deep", "very_expensive", 0),
    FeatureDefinition("ml.model_version",       "str",   "Version tag of the model that produced this score",       "ml_analyzer",     "deep", "very_expensive", 0),
)
