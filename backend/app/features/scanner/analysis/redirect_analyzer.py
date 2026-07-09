import asyncio
import re
from urllib.parse import urlparse, unquote
import httpx
from app.features.scanner.analysis.base import BaseAnalyzer, AnalyzerResult
from app.features.scanner.analysis.registry import AnalyzerRegistry
from loguru import logger


@AnalyzerRegistry.register
class RedirectAnalyzer(BaseAnalyzer):
    """
    Scores a URL based on real HTTP redirect sequences and security headers.

    Sends an HTTP query using httpx, traces every hop in the redirection chain,
    and analyzes response headers for security features.

    Weight : 0.10
    """

    name: str = "redirect_analyzer"
    default_weight: float = 0.10
    cost_class = "expensive"
    timeout_seconds = 5.0
    path = "deep"

    # Common open-redirect query-parameter names (lexical check)
    _REDIRECT_PARAM_PATTERN = re.compile(
        r"(?:^|&)(?:redirect|url|return|next|goto|dest|redir)=",
        re.IGNORECASE,
    )

    async def analyze(self, url: str, domain: str, cache_client=None) -> AnalyzerResult:
        flags: list[str] = []
        
        parsed = urlparse(url)
        query: str = parsed.query or ""
        
        # 1. Lexical checks (fast checks on input URL)
        if self._REDIRECT_PARAM_PATTERN.search(query):
            flags.append("URL query string contains common open-redirect parameter names")
        
        if len(re.findall(r"https?://", unquote(url).lower())) > 1:
            flags.append("URL contains multiple embedded 'http(s)://' substrings — indicative of URL-within-URL redirection")

        # 2. Live HTTP/Redirect & Header Checks
        redirect_count = 0
        final_url = url
        has_connection_error = False
        security_headers_present = {
            "Strict-Transport-Security": False,
            "Content-Security-Policy": False,
            "X-Frame-Options": False,
            "X-Content-Type-Options": False
        }
        server_header = None
        status_code = None

        try:
            # Send HTTP request with redirect tracing
            # We use a standard user agent to avoid being blocked by anti-bot systems
            headers_to_send = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            }
            async with httpx.AsyncClient(timeout=self.timeout_seconds, follow_redirects=True) as client:
                response = await client.get(url, headers=headers_to_send)
                status_code = response.status_code
                redirect_count = len(response.history)
                final_url = str(response.url)
                
                # Check security headers on final response
                resp_headers = response.headers
                server_header = resp_headers.get("server")
                
                for header in security_headers_present.keys():
                    if header in resp_headers:
                        security_headers_present[header] = True

                # Check redirect hops for protocol degradation or domain switching
                if redirect_count > 0:
                    flags.append(f"HTTP request redirected {redirect_count} times")
                    
                    # Protocol check: did any redirect jump go from HTTPS to HTTP?
                    previous_was_https = url.lower().startswith("https://")
                    for hop in response.history:
                        hop_is_https = str(hop.url).lower().startswith("https://")
                        if previous_was_https and not hop_is_https:
                            flags.append("Redirect chain degraded from secure HTTPS to unencrypted HTTP link")
                        previous_was_https = hop_is_https
                    
                    # Cross-domain check: did final domain mismatch target domain?
                    final_domain = urlparse(final_url).hostname or ""
                    if final_domain and final_domain.lower() != domain.lower():
                        flags.append(f"URL redirects across domains: '{domain}' -> '{final_domain}'")

        except httpx.HTTPError as e:
            flags.append(f"Failed to connect to target URL: {type(e).__name__}")
            has_connection_error = True
        except Exception as e:
            flags.append(f"Network error during HTTP lookup: {str(e)}")
            has_connection_error = True

        # 3. Handle security headers flags if connection succeeded
        if not has_connection_error:
            missing_headers = [h for h, present in security_headers_present.items() if not present]
            if missing_headers:
                flags.append(f"Missing security header(s): {', '.join(missing_headers)}")

        # Compute threat score
        score = 0.0
        if has_connection_error:
            score = 50.0  # Offline / connection failed
        else:
            # Score increments with redirections and missing headers
            score = float(min(len(flags) * 20, 100))

        # Build final explanation
        if not flags:
            explanation = "HTTP connection succeeded. Security headers are complete and no redirection anomalies were detected."
        else:
            bullet_points = "\n".join(f"  • {f}" for f in flags)
            explanation = (
                f"The HTTP analysis flagged {len(flags)} indicator(s):\n"
                f"{bullet_points}\n"
                "Redirections and missing security headers can indicate unverified forwarding or insecure host deployments."
            )

        feature_vector = {
            "redirect.count": redirect_count,
            "redirect.final_url": final_url,
            "redirect.connection_error": has_connection_error,
            "redirect.status_code": status_code,
            "redirect.server": server_header,
            "redirect.hsts": security_headers_present["Strict-Transport-Security"],
            "redirect.csp": security_headers_present["Content-Security-Policy"],
            "redirect.xfo": security_headers_present["X-Frame-Options"],
            "redirect.xcto": security_headers_present["X-Content-Type-Options"],
        }

        return AnalyzerResult(
            analyzer_name=self.name,
            score=score,
            weight=self.default_weight,
            flags=flags,
            explanation=explanation,
            feature_vector=feature_vector,
        )
