import math
from collections import Counter
from datetime import datetime, timezone
import httpx
from app.features.scanner.analysis.base import BaseAnalyzer, AnalyzerResult
from app.features.scanner.analysis.registry import AnalyzerRegistry
from loguru import logger

# ---------------------------------------------------------------------------
# Known brand names and their *only* legitimate apex domains
# ---------------------------------------------------------------------------
_BRAND_OFFICIAL_DOMAINS: dict[str, str] = {
    "paypal":    "paypal.com",
    "google":    "google.com",
    "microsoft": "microsoft.com",
    "amazon":    "amazon.com",
    "facebook":  "facebook.com",
    "netflix":   "netflix.com",
    "apple":     "apple.com",
    "instagram": "instagram.com",
    "twitter":   "twitter.com",
}

# Common leetspeak / typosquatting variants for each brand
_BRAND_TYPOS: dict[str, list[str]] = {
    "paypal":    ["paypa1", "paypa1", "paypаl"],        # noqa: RUF001 – Cyrillic 'а'
    "google":    ["g00gle", "googIe", "g0ogle"],
    "microsoft": ["microsofft", "m1crosoft", "micros0ft"],
    "amazon":    ["arnazon", "amaz0n", "amazоn"],       # noqa: RUF001 – Cyrillic 'о'
    "facebook":  ["faceb00k", "faceb0ok", "facebok"],
    "netflix":   ["netfl1x", "netf1ix", "n3tflix"],
    "apple":     ["app1e", "apрle", "appIe"],           # noqa: RUF001 – Cyrillic 'р'
}

# Shannon entropy threshold above which a domain is considered high-entropy
_ENTROPY_THRESHOLD = 3.5

# Domain length threshold
_LENGTH_THRESHOLD = 30

# Maximum acceptable hyphens before flagging
_MAX_HYPHENS = 2


def shannon_entropy(s: str) -> float:
    """Calculate the Shannon entropy of string *s*."""
    if not s:
        return 0.0
    counts = Counter(s)
    total = len(s)
    return -sum(
        (freq / total) * math.log2(freq / total)
        for freq in counts.values()
    )


@AnalyzerRegistry.register
class DomainAnalyzer(BaseAnalyzer):
    """
    Entropy-based, brand-impersonation, and WHOIS analysis of the domain name.

    Performs live checks:
      1. Shannon entropy of the domain string
      2. Domain length checks
      3. Typosquatting checks
      4. Brand impersonation checks
      5. Hyphens count checks
      6. Domain age & Registrar checks using live RDAP queries
      
    Weight: 0.15
    """

    name = "domain_analyzer"
    default_weight = 0.15
    cost_class = "medium"
    timeout_seconds = 3.0
    path = "fast"

    async def analyze(self, url: str, domain: str, cache_client=None) -> AnalyzerResult:
        flags: list[str] = []
        triggered: int = 0
        total_checks: int = 6

        # Strip leading "www."
        bare_domain = domain[4:] if domain.startswith("www.") else domain

        # ── Check 1: Shannon entropy ─────────────────────────────────────────
        # Extract second-level label
        parts = bare_domain.rsplit(".", 1)
        label = parts[0].split(".")[-1] if len(parts) == 2 else bare_domain
        entropy = shannon_entropy(label)
        if entropy > _ENTROPY_THRESHOLD:
            flags.append(
                f"High Shannon entropy ({entropy:.2f} bits) in domain label '{label}' — possible DGA"
            )
            triggered += 1

        # ── Check 2: Domain length ───────────────────────────────────────────
        if len(bare_domain) > _LENGTH_THRESHOLD:
            flags.append(
                f"Domain is unusually long: {len(bare_domain)} characters (threshold: {_LENGTH_THRESHOLD})"
            )
            triggered += 1

        # ── Check 3: Brand typosquatting patterns ────────────────────────────
        domain_lower = bare_domain.lower()
        typo_hits: list[str] = []
        for brand, variants in _BRAND_TYPOS.items():
            for variant in variants:
                if variant in domain_lower:
                    typo_hits.append(f"'{variant}' (targets: {brand})")
        if typo_hits:
            flags.append(f"Typosquatting pattern(s) detected: {', '.join(typo_hits)}")
            triggered += 1

        # ── Check 4: Legitimate brand name in non-official domain ─────────────
        impersonation_hits: list[str] = []
        for brand, official in _BRAND_OFFICIAL_DOMAINS.items():
            if brand in domain_lower and not self._is_official(bare_domain, official):
                impersonation_hits.append(f"'{brand}' (official: {official})")
        if impersonation_hits:
            flags.append(
                f"Brand impersonation detected — brand name(s) found in non-official domain: {', '.join(impersonation_hits)}"
            )
            triggered += 1

        # ── Check 5: Excessive hyphens ───────────────────────────────────────
        hyphen_count = bare_domain.count("-")
        if hyphen_count > _MAX_HYPHENS:
            flags.append(
                f"Excessive hyphens in domain: {hyphen_count} (threshold: {_MAX_HYPHENS})"
            )
            triggered += 1

        # ── Check 6: Domain age & Registrar (Live RDAP WHOIS query) ──────────
        domain_age_days = 0
        registrar_name = "Unknown Registrar"
        rdap_error = None

        rdap_info = await self._fetch_rdap_info(bare_domain)
        if rdap_info and rdap_info.get("created_date"):
            created_date = rdap_info["created_date"]
            registrar_name = rdap_info.get("registrar", "Unknown Registrar")
            
            now = datetime.now(timezone.utc)
            domain_age_days = (now - created_date).days
            
            if domain_age_days < 30:
                flags.append(
                    f"Domain was registered only {domain_age_days} day(s) ago — newly registered domains are a strong phishing indicator"
                )
                triggered += 1
            else:
                logger.debug(f"[DomainAnalyzer] Domain age is {domain_age_days} days for {domain}")
        else:
            rdap_error = rdap_info.get("error") if rdap_info else "Failed to parse RDAP"
            flags.append("Domain registration age is unknown (WHOIS/RDAP query failed)")
            if rdap_error and "timeout" in str(rdap_error).lower():
                registrar_name = "status = timeout"
                domain_age_days = "status = timeout"
            else:
                registrar_name = "status = unavailable"
                domain_age_days = "status = unavailable"
            triggered += 1

        # ── Scoring ──────────────────────────────────────────────────────────
        score = round((triggered / total_checks) * 100, 2)
        explanation = self._build_explanation(bare_domain, entropy, triggered, total_checks, flags)

        digit_count = sum(c.isdigit() for c in label)
        digit_ratio = digit_count / max(len(label), 1)

        feature_vector = {
            "domain.length": len(bare_domain),
            "domain.entropy": round(entropy, 4),
            "domain.hyphen_count": hyphen_count,
            "domain.digit_ratio": round(digit_ratio, 4),
            "domain.brand_impersonation": len(impersonation_hits) > 0,
            "domain.typosquatting": len(typo_hits) > 0,
            "domain.age_days": domain_age_days,
            "domain.registrar": registrar_name,
            "domain.rdap_error": rdap_error,
        }

        return AnalyzerResult(
            analyzer_name=self.name,
            score=score,
            weight=self.default_weight,
            flags=flags,
            explanation=explanation,
            feature_vector=feature_vector,
        )

    async def _fetch_rdap_info(self, domain: str) -> dict | None:
        """Fetch domain registration details from public RDAP bootstrap API."""
        # Clean domain names for RDAP (e.g. check standard apex domain)
        parts = domain.split(".")
        if len(parts) > 2:
            # simple apex recovery (e.g. login.paypal.com -> paypal.com)
            # note: this works for simple TLDs, for complex ones (e.g. co.uk) we just pass the domain
            if parts[-2] not in ("co", "org", "net", "gov", "ac", "edu"):
                domain = ".".join(parts[-2:])
        
        url = f"https://rdap.org/domain/{domain}"
        async with httpx.AsyncClient(timeout=2.0) as client:
            try:
                response = await client.get(url, follow_redirects=True)
                if response.status_code == 200:
                    data = response.json()
                    
                    # 1. Parse created/registration date
                    created_date = None
                    events = data.get("events", [])
                    for event in events:
                        action = event.get("eventAction", "")
                        if action in ("registration", "creation"):
                            date_str = event.get("eventDate", "")
                            # Standardize ISO date
                            date_str = date_str.replace("Z", "+00:00")
                            try:
                                created_date = datetime.fromisoformat(date_str)
                            except ValueError:
                                # handle older format
                                if len(date_str) > 19:
                                    date_str = date_str[:19] + "+00:00"
                                    created_date = datetime.fromisoformat(date_str)
                            break
                    
                    # 2. Parse registrar entity
                    registrar = "Unknown Registrar"
                    for entity in data.get("entities", []):
                        roles = entity.get("roles", [])
                        if "registrar" in roles:
                            vcard = entity.get("vcardArray", [])
                            if len(vcard) > 1:
                                for prop in vcard[1]:
                                    if prop[0] == "fn":
                                        registrar = prop[3]
                                        break
                    
                    return {"created_date": created_date, "registrar": registrar}
                else:
                    return {"error": f"HTTP {response.status_code}"}
            except Exception as e:
                return {"error": str(e)}

    @staticmethod
    def _is_official(domain: str, official: str) -> bool:
        domain = domain.lower().rstrip(".")
        official = official.lower().rstrip(".")
        return domain == official or domain.endswith("." + official)

    @staticmethod
    def _build_explanation(
        domain: str,
        entropy: float,
        triggered: int,
        total: int,
        flags: list[str],
    ) -> str:
        if triggered == 0:
            return (
                f"Domain analysis of '{domain}' found no suspicious indicators. "
                f"Shannon entropy is {entropy:.2f} bits, and structure appears normal."
            )

        severity = (
            "low" if triggered <= 2
            else "moderate" if triggered <= 4
            else "high"
        )
        lines = [
            f"Domain analysis of '{domain}' triggered {triggered} of {total} checks "
            f"(entropy: {entropy:.2f} bits — {severity} suspicion level):"
        ]
        for flag in flags:
            lines.append(f"  • {flag}")
        return "\n".join(lines)
