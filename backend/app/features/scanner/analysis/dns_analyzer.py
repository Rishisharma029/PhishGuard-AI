import asyncio
import socket
from typing import List
import dns.resolver
from app.features.scanner.analysis.base import BaseAnalyzer, AnalyzerResult
from app.features.scanner.analysis.registry import AnalyzerRegistry
from loguru import logger


@AnalyzerRegistry.register
class DNSAnalyzer(BaseAnalyzer):
    """
    Analyses DNS characteristics of the target domain using live queries.

    Performs live checks:
      1. Domain resolution (A/AAAA records)
      2. Mail Exchange (MX) records presence
      3. SPF/DMARC TXT record validation
      4. Dynamic/Suspicious DNS providers checks
      
    Weight: 0.15
    """

    name = "dns_analyzer"
    default_weight = 0.15
    cost_class = "medium"
    timeout_seconds = 3.0
    path = "fast"

    # Free / dynamic DNS providers frequently abused in phishing campaigns
    _suspicious_dns_providers = {
        "duckdns.org", "noip.com", "ddns.net",
        "changeip.com", "dynu.com", "afraid.org",
        "hopto.org", "zapto.org", "sytes.net",
    }

    async def analyze(self, url: str, domain: str, cache_client=None) -> AnalyzerResult:
        flags: list[str] = []
        
        # Check dynamic DNS providers first (lexical)
        free_dns_provider = False
        for provider in self._suspicious_dns_providers:
            if domain.endswith(provider):
                flags.append(f"Domain is hosted on free dynamic DNS provider: {provider}")
                free_dns_provider = True
                break

        # Live DNS Resolution
        resolver = dns.resolver.Resolver()
        resolver.timeout = self.timeout_seconds
        resolver.lifetime = self.timeout_seconds

        resolved = False
        ip_addresses: List[str] = []
        has_mx = False
        has_spf = False
        has_dmarc = False
        dns_error = None

        try:
            # 1. Resolve A records
            a_records = await asyncio.to_thread(resolver.resolve, domain, "A")
            ip_addresses = [r.to_text() for r in a_records]
            resolved = True
        except (dns.resolver.NXDOMAIN, dns.resolver.NoNameservers):
            flags.append("Domain does not resolve to any active IP address (NXDOMAIN)")
            dns_error = "NXDOMAIN"
        except Exception as e:
            dns_error = str(e)
            logger.debug(f"[DNSAnalyzer] A query failed for {domain}: {e}")

        # If domain resolves, perform additional lookups
        if resolved:
            # 2. Check MX records (Mail servers)
            try:
                mx_records = await asyncio.to_thread(resolver.resolve, domain, "MX")
                has_mx = len(mx_records) > 0
            except Exception:
                flags.append("Domain lacks Mail Exchanger (MX) records — unusual for legitimate corporate domains")
                has_mx = False

            # 3. Check TXT records for SPF
            try:
                txt_records = await asyncio.to_thread(resolver.resolve, domain, "TXT")
                for record in txt_records:
                    txt_data = "".join([txt.decode("utf-8") if isinstance(txt, bytes) else txt for txt in record.strings])
                    if "v=spf1" in txt_data.lower():
                        has_spf = True
            except Exception:
                has_spf = False

            if not has_spf:
                flags.append("Domain lacks SPF (Sender Policy Framework) email authentication record")

            # 4. Check DMARC record
            try:
                dmarc_records = await asyncio.to_thread(resolver.resolve, f"_dmarc.{domain}", "TXT")
                for record in dmarc_records:
                    txt_data = "".join([txt.decode("utf-8") if isinstance(txt, bytes) else txt for txt in record.strings])
                    if "v=dmarc1" in txt_data.lower():
                        has_dmarc = True
            except Exception:
                has_dmarc = False

            if not has_dmarc:
                flags.append("Domain lacks DMARC email spoofing protection configuration")

        # 5. Check hostname structural indicators
        parts = domain.split(".")
        sld = parts[0] if parts else domain
        short_sld = len(sld) < 4
        if short_sld:
            flags.append("Second-level domain is unusually short")

        digit_ratio = sum(c.isdigit() for c in sld) / max(len(sld), 1)
        numeric_heavy = digit_ratio > 0.5
        if numeric_heavy:
            flags.append(f"Domain is {int(digit_ratio*100)}% numeric — high probability of algorithmically generated name")

        # Compute threat score
        # Base score on triggered flags
        score_multiplier = 25
        if not resolved:
            score = 80.0  # high threat if NXDOMAIN / inactive but scanned
        else:
            score = float(min(len(flags) * score_multiplier, 100))

        explanation = (
            f"DNS analysis found {len(flags)} indicator(s) for domain '{domain}'. "
            + ("; ".join(flags[:3]) if flags else "No suspicious DNS characteristics detected.")
        )

        feature_vector = {
            "dns.resolved": resolved,
            "dns.ip_address": ip_addresses[0] if ip_addresses else "Unknown",
            "dns.ip_count": len(ip_addresses),
            "dns.has_mx": has_mx,
            "dns.has_spf": has_spf,
            "dns.has_dmarc": has_dmarc,
            "dns.free_dns_provider": free_dns_provider,
            "dns.short_sld": short_sld,
            "dns.numeric_heavy": numeric_heavy,
            "dns.error": dns_error,
        }

        return AnalyzerResult(
            analyzer_name=self.name,
            score=score,
            weight=self.default_weight,
            flags=flags,
            explanation=explanation,
            feature_vector=feature_vector,
        )
