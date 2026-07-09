from app.features.scanner.analysis.base import BaseAnalyzer, AnalyzerResult
from app.features.scanner.analysis.registry import AnalyzerRegistry
import re
from urllib.parse import urlparse


# ---------------------------------------------------------------------------
# Known suspicious TLDs
# ---------------------------------------------------------------------------
_SUSPICIOUS_TLDS = {".xyz", ".tk", ".top", ".club", ".gq", ".ml", ".ga", ".cf"}

# Sensitive keywords that phishing URLs frequently include
_SENSITIVE_KEYWORDS = {
    "login", "secure", "verify", "account", "update",
    "banking", "paypal", "ebay", "signin", "confirm",
}

# Special characters whose frequency contributes to the score
_SPECIAL_CHARS = ["-", "@", "//", "%", "?", "=", "&"]

# IPv4 pattern (bare IP or IP-in-authority)
_IP_RE = re.compile(
    r"^(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}"
    r"(?:25[0-5]|2[0-4]\d|[01]?\d\d?)$"
)


@AnalyzerRegistry.register
class URLAnalyzer(BaseAnalyzer):
    """
    Lexical / structural analysis of the raw URL.

    No network I/O — all checks are performed locally against the URL string
    and its parsed components.  Results are deterministic and do not need
    caching.

    Weight: 0.20  (lexical signals are a strong but not conclusive indicator)
    """

    name = "url_analyzer"
    default_weight = 0.20
    cost_class = "cheap"
    timeout_seconds = 1.0
    path = "fast"

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    async def analyze(self, url: str, domain: str, cache_client=None) -> AnalyzerResult:
        """
        Run all lexical URL checks and return a consolidated AnalyzerResult.

        Args:
            url:          Full URL being scanned (including scheme).
            domain:       Extracted hostname/domain (without port).
            cache_client: Not used by this analyzer (all checks are local).

        Returns:
            AnalyzerResult with score 0–100, a list of triggered flags,
            and a human-readable explanation.
        """
        flags: list[str] = []
        triggered: int = 0
        total_checks: int = 7          # total number of distinct check categories

        parsed = self._safe_parse(url)

        # Remove scheme prefix for lexical and length analysis
        clean_url = url
        if url.lower().startswith("https://"):
            clean_url = url[8:]
        elif url.lower().startswith("http://"):
            clean_url = url[7:]

        # ── Check 1: URL length ──────────────────────────────────────────────
        if len(clean_url) > 75:
            flags.append(f"Suspicious URL length: {len(clean_url)} characters (threshold: 75)")
            triggered += 1

        # ── Check 2: Special character density ──────────────────────────────
        special_hits: list[str] = []
        for char in _SPECIAL_CHARS:
            count = clean_url.count(char)
            if count > 0:
                special_hits.append(f"'{char}'×{count}")
        if special_hits:
            flags.append(f"High special-character density: {', '.join(special_hits)}")
            triggered += 1

        # ── Check 3: IP address used instead of domain name ──────────────────
        hostname = parsed.hostname or domain
        if self._is_ip_address(hostname):
            flags.append(f"URL uses a raw IP address instead of a domain name: {hostname}")
            triggered += 1

        # ── Check 4: Subdomain depth (dot count in hostname) ─────────────────
        dot_count = hostname.count(".")
        if dot_count > 3:
            flags.append(
                f"Excessive subdomain depth: {dot_count} dots in hostname '{hostname}'"
            )
            triggered += 1

        # ── Check 5: Sensitive keywords in URL ───────────────────────────────
        clean_url_lower = clean_url.lower()
        found_keywords = [kw for kw in _SENSITIVE_KEYWORDS if kw in clean_url_lower]
        if found_keywords:
            flags.append(
                f"Sensitive keyword(s) found in URL: {', '.join(sorted(found_keywords))}"
            )
            triggered += 1

        # ── Check 6: Non-standard port number ────────────────────────────────
        port = parsed.port
        if port is not None and port not in (80, 443):
            flags.append(f"Non-standard port in URL: {port} (expected 80 or 443)")
            triggered += 1

        # ── Check 7: Suspicious top-level domain ─────────────────────────────
        tld = self._extract_tld(hostname)
        if tld and tld.lower() in _SUSPICIOUS_TLDS:
            flags.append(f"Suspicious TLD detected: '{tld}'")
            triggered += 1

        # ── Scoring ──────────────────────────────────────────────────────────
        score = round((triggered / total_checks) * 100, 2)

        explanation = self._build_explanation(triggered, total_checks, flags)

        # Compute features for registry
        import math
        def char_entropy(s: str) -> float:
            if not s: return 0.0
            counts = {}
            for c in s:
                counts[c] = counts.get(c, 0) + 1
            return -sum((count / len(s)) * math.log2(count / len(s)) for count in counts.values())

        url_len = len(clean_url)
        url_ent = char_entropy(clean_url)
        digit_count = sum(c.isdigit() for c in clean_url)
        digit_ratio = digit_count / max(url_len, 1)
        symbol_count = sum(clean_url.count(char) for char in _SPECIAL_CHARS)
        has_port = port is not None and port not in (80, 443)
        tld_suspicious = tld is not None and tld.lower() in _SUSPICIOUS_TLDS

        feature_vector = {
            "url.length": url_len,
            "url.entropy": round(url_ent, 4),
            "url.digit_ratio": round(digit_ratio, 4),
            "url.symbol_count": symbol_count,
            "url.subdomain_depth": dot_count,
            "url.is_ip": self._is_ip_address(hostname),
            "url.has_port": has_port,
            "url.tld_suspicious": tld_suspicious,
            "url.keyword_count": len(found_keywords),
        }

        return AnalyzerResult(
            analyzer_name=self.name,
            score=score,
            weight=self.default_weight,
            flags=flags,
            explanation=explanation,
            feature_vector=feature_vector,
        )

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _safe_parse(url: str):
        """Safely parse a URL, prepending a scheme if missing."""
        if not re.match(r"^[a-zA-Z][a-zA-Z0-9+\-.]*://", url):
            url = "http://" + url
        try:
            return urlparse(url)
        except Exception:
            return urlparse("")

    @staticmethod
    def _is_ip_address(hostname: str) -> bool:
        """Return True if *hostname* is a bare IPv4 address."""
        return bool(_IP_RE.match(hostname or ""))

    @staticmethod
    def _extract_tld(hostname: str) -> str | None:
        """
        Return the TLD portion of *hostname* (e.g. '.xyz' from 'evil.login.xyz').
        Returns None for bare hostnames with no dot.
        """
        parts = hostname.rsplit(".", 1)
        if len(parts) == 2:
            return f".{parts[-1]}"
        return None

    @staticmethod
    def _build_explanation(triggered: int, total: int, flags: list[str]) -> str:
        """Compose a concise narrative summarising the URL analysis results."""
        if triggered == 0:
            return (
                "URL lexical analysis found no suspicious structural indicators. "
                "The URL length, character distribution, hostname, and TLD all appear normal."
            )

        severity = (
            "low" if triggered <= 2
            else "moderate" if triggered <= 4
            else "high"
        )
        summary_lines = [
            f"URL lexical analysis triggered {triggered} of {total} checks "
            f"({severity} suspicion level):"
        ]
        for flag in flags:
            summary_lines.append(f"  • {flag}")
        summary_lines.append(
            "These structural anomalies are consistent with phishing URL construction patterns."
        )
        return "\n".join(summary_lines)
