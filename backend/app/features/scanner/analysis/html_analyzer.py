import asyncio
from urllib.parse import urlparse
from html.parser import HTMLParser
import httpx
from app.features.scanner.analysis.base import BaseAnalyzer, AnalyzerResult
from app.features.scanner.analysis.registry import AnalyzerRegistry
from loguru import logger

# In-memory cache for fetched HTML content to avoid multiple outbound requests
# across different analyzers (HTML, JS, etc.)
_html_fetch_cache = {}
_html_fetch_lock = asyncio.Lock()


async def get_cached_html(url: str, timeout: float = 5.0) -> str:
    """Fetch target webpage HTML content, utilizing a thread-safe async memory cache."""
    async with _html_fetch_lock:
        if url in _html_fetch_cache:
            return _html_fetch_cache[url]

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5",
        }
        
        # Ensure we have a proper scheme
        target_url = url
        if not target_url.lower().startswith(("http://", "https://")):
            target_url = "https://" + target_url

        try:
            async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
                response = await client.get(target_url, headers=headers)
                html_content = response.text
                _html_fetch_cache[url] = html_content
                return html_content
            # Fallback to HTTP if HTTPS fails
        except httpx.HTTPError:
            if target_url.startswith("https://"):
                target_url = "http://" + target_url.split("https://")[1]
                try:
                    async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
                        response = await client.get(target_url, headers=headers)
                        html_content = response.text
                        _html_fetch_cache[url] = html_content
                        return html_content
                except Exception:
                    pass
        except Exception:
            pass
        
        # Return empty string if all fetch attempts fail
        _html_fetch_cache[url] = ""
        return ""


class PhishHTMLParser(HTMLParser):
    """Subclass of standard HTMLParser to extract layout artifacts and login form targets."""
    
    def __init__(self):
        super().__init__()
        self.forms = []
        self.iframes_count = 0
        self.password_inputs_count = 0
        self.has_meta_refresh = False

    def handle_starttag(self, tag, attrs):
        attrs_dict = dict(attrs)
        if tag == "form":
            self.forms.append(attrs_dict)
        elif tag == "iframe":
            self.iframes_count += 1
        elif tag == "input":
            if attrs_dict.get("type", "").lower() == "password":
                self.password_inputs_count += 1
        elif tag == "meta":
            if attrs_dict.get("http-equiv", "").lower() == "refresh":
                self.has_meta_refresh = True


@AnalyzerRegistry.register
class HtmlAnalyzer(BaseAnalyzer):
    """
    Scores a URL based on HTML DOM layout, form action paths, and embedded frames.

    Performs live checks:
      1. Downloads raw HTML body
      2. Counts forms and evaluates action endpoints (cross-origin posting)
      3. Identifies hidden iframes
      4. Detects credential inputs (password fields)
      5. Scans for client-side meta refresh redirects
      
    Weight: 0.10
    """

    name: str = "html_analyzer"
    default_weight: float = 0.10
    cost_class = "expensive"
    timeout_seconds = 5.0
    path = "deep"

    async def analyze(self, url: str, domain: str, cache_client=None) -> AnalyzerResult:
        flags: list[str] = []
        
        # 1. Fetch real HTML
        html_content = await get_cached_html(url, timeout=self.timeout_seconds)
        
        if not html_content:
            flags.append("Could not retrieve HTML source code from target URL (empty or offline)")
            return AnalyzerResult(
                analyzer_name=self.name,
                score=60.0,
                weight=self.default_weight,
                flags=flags,
                explanation="Failed to download page HTML for structural analysis.",
                feature_vector={
                    "html.fetched": False,
                    "html.forms_count": 0,
                    "html.external_forms": 0,
                    "html.http_forms": 0,
                    "html.iframes_count": 0,
                    "html.password_inputs": 0,
                    "html.meta_refresh": False,
                }
            )

        # 2. Parse HTML
        parser = PhishHTMLParser()
        try:
            parser.feed(html_content)
        except Exception as e:
            logger.debug(f"[HtmlAnalyzer] HTML parsing error: {e}")

        # 3. Apply heuristics
        forms_count = len(parser.forms)
        external_forms = 0
        http_forms = 0
        
        for form in parser.forms:
            action = form.get("action", "").strip()
            if action:
                parsed_action = urlparse(action)
                # Form posts to insecure HTTP endpoint
                if parsed_action.scheme == "http":
                    http_forms += 1
                    flags.append(f"Insecure Form Action: form submits credentials via plaintext HTTP ('{action}')")
                
                # Form posts to a different apex domain
                if parsed_action.netloc:
                    action_host = parsed_action.netloc.lower()
                    if action_host != domain.lower() and not action_host.endswith("." + domain.lower()):
                        external_forms += 1
                        flags.append(f"Suspicious Form Target: form posts inputs to external domain ('{action}')")

        if parser.password_inputs_count > 0:
            flags.append(f"Page contains password input field(s) ({parser.password_inputs_count})")
            
        if parser.iframes_count > 0:
            flags.append(f"Page contains iframe element(s) ({parser.iframes_count}) — potential clickjacking/frame overlay")
            
        if parser.has_meta_refresh:
            flags.append("Page uses client-side HTML meta refresh redirection")

        # Compute threat score
        score = 0.0
        if flags:
            # Form submission to external domain is extremely high threat (90+)
            if external_forms > 0 and parser.password_inputs_count > 0:
                score = 95.0
            else:
                score = float(min(len(flags) * 25, 100))

        # Build explanation
        if not flags:
            explanation = "HTML analysis found no anomalies. No credential inputs, frames, or external form endpoints identified."
        else:
            bullet_points = "\n".join(f"  • {f}" for f in flags)
            explanation = (
                f"HTML analysis triggered {len(flags)} indicator(s):\n"
                f"{bullet_points}\n"
                "External form targets and credential collection on unverified domains are primary indicators of phishing websites."
            )

        feature_vector = {
            "html.fetched": True,
            "html.forms_count": forms_count,
            "html.external_forms": external_forms,
            "html.http_forms": http_forms,
            "html.iframes_count": parser.iframes_count,
            "html.password_inputs": parser.password_inputs_count,
            "html.meta_refresh": parser.has_meta_refresh,
        }

        return AnalyzerResult(
            analyzer_name=self.name,
            score=score,
            weight=self.default_weight,
            flags=flags,
            explanation=explanation,
            feature_vector=feature_vector,
        )
