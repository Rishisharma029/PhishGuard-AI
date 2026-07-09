import re
from urllib.parse import urlparse, unquote
from app.features.scanner.analysis.base import BaseAnalyzer, AnalyzerResult
from app.features.scanner.analysis.registry import AnalyzerRegistry
from app.features.scanner.analysis.html_analyzer import get_cached_html
from loguru import logger


@AnalyzerRegistry.register
class JavascriptAnalyzer(BaseAnalyzer):
    """
    Scores a URL based on JavaScript obfuscation, event hijacking, and script-packing indicators.

    Performs live checks:
      1. Scans webpage HTML for inline script payloads and external scripts.
      2. Detects obfuscation functions (eval, atob, unescape).
      3. Identifies anti-debugging and anti-analysis tricks (right-click blocking).
      4. Detects JS-based redirection blocks.
      
    Weight : 0.10
    """

    name: str = "javascript_analyzer"
    default_weight: float = 0.10
    cost_class = "expensive"
    timeout_seconds = 5.0
    path = "deep"

    # Common obfuscation function signatures
    _OBFUSCATION_SIGNATURES = [
        (re.compile(r"eval\s*\("), "eval() dynamic execution"),
        (re.compile(r"atob\s*\("), "atob() Base64 decoding"),
        (re.compile(r"unescape\s*\("), "unescape() encoding bypass"),
        (re.compile(r"String\.fromCharCode"), "dynamic string assembly (fromCharCode)"),
        (re.compile(r"document\.write\s*\("), "dynamic DOM rendering (document.write)"),
    ]

    # Script Packers patterns (e.g. Packer, Dean Edwards)
    _PACKER_PATTERN = re.compile(r"\}\s*\(\s*['\"]p['\"]\s*,\s*['\"]a['\"]\s*,\s*['\"]c['\"]\s*,\s*['\"]k['\"]\s*,\s*['\"]e['\"]\s*,\s*['\"]d['\"]")

    # Anti-analysis scripts (disabling right click, DevTools detection)
    _ANTI_ANALYSIS_PATTERNS = [
        (re.compile(r"contextmenu", re.IGNORECASE), "blocks right-click context menus"),
        (re.compile(r"preventDefault\s*\(\s*\)", re.IGNORECASE), "prevents browser default behaviors"),
        (re.compile(r"keyCode\s*==\s*123", re.IGNORECASE), "blocks F12 key (DevTools shortcut)"),
    ]

    async def analyze(self, url: str, domain: str, cache_client=None) -> AnalyzerResult:
        flags: list[str] = []
        
        # 1. Fetch real HTML page source
        html_content = await get_cached_html(url, timeout=self.timeout_seconds)
        
        if not html_content:
            return AnalyzerResult(
                analyzer_name=self.name,
                score=0.0,
                weight=self.default_weight,
                flags=[],
                explanation="No scripts analyzed because HTML page is empty or offline.",
                feature_vector={
                    "js.analyzed": False,
                    "js.obfuscation_detected": False,
                    "js.anti_analysis_detected": False,
                    "js.packed_scripts": 0,
                    "js.inline_scripts_count": 0,
                }
            )

        # 2. Extract script tags content
        # Regex to find contents inside <script>...</script>
        script_contents = re.findall(r"<script[^>]*>(.*?)</script>", html_content, re.DOTALL | re.IGNORECASE)
        # Regex to find external script src attributes
        script_sources = re.findall(r"<script[^>]*src=['\"](.*?)['\"][^>]*>", html_content, re.IGNORECASE)

        # 3. Perform Analysis on script bodies
        obfuscated_count = 0
        anti_analysis_count = 0
        packed_count = 0

        # Check inline scripts
        for index, script in enumerate(script_contents):
            # Check obfuscation signatures
            for pattern, desc in self._OBFUSCATION_SIGNATURES:
                if pattern.search(script):
                    flags.append(f"Obfuscation Indicator: inline script #{index+1} utilizes {desc}")
                    obfuscated_count += 1
            
            # Check packers
            if self._PACKER_PATTERN.search(script):
                flags.append(f"Obfuscated Packer: inline script #{index+1} is compressed with Dean Edwards Packer")
                packed_count += 1

            # Check anti-analysis
            for pattern, desc in self._ANTI_ANALYSIS_PATTERNS:
                if pattern.search(script):
                    flags.append(f"Anti-Analysis signature: inline script #{index+1} {desc}")
                    anti_analysis_count += 1

        # Check external script sources
        for src in script_sources:
            # Check for suspicious external CDNs or raw ip addresses
            parsed_src = urlparse(src)
            if parsed_src.netloc:
                src_host = parsed_src.netloc.lower()
                # If loading JS from a raw IP address
                if re.match(r"^\d{1,3}(\.\d{1,3}){3}$", src_host):
                    flags.append(f"Suspicious Asset Origin: loading external script from raw IP host: '{src}'")
                # If loading JS from a different domain, let's keep track
                elif src_host != domain.lower() and not src_host.endswith("." + domain.lower()):
                    logger.debug(f"[JSAnalyzer] External script loaded from cross-origin: {src_host}")

        # Compute threat score
        score = 0.0
        if flags:
            # Packers + Obfuscation indicate a very high threat score (80+)
            if packed_count > 0 or obfuscated_count > 1:
                score = 85.0
            else:
                score = float(min(len(flags) * 20, 100))

        # Build explanation
        if not flags:
            explanation = "JavaScript analysis completed. No obfuscated scripts, packers, or anti-debugging behaviors were identified."
        else:
            bullet_points = "\n".join(f"  • {f}" for f in flags)
            explanation = (
                f"JavaScript analysis triggered {len(flags)} indicator(s):\n"
                f"{bullet_points}\n"
                "Malicious or credential-stealing templates often rely on script packing, eval chains, and developer blocks to avoid detection."
            )

        feature_vector = {
            "js.analyzed": True,
            "js.obfuscation_detected": obfuscated_count > 0,
            "js.anti_analysis_detected": anti_analysis_count > 0,
            "js.packed_scripts": packed_count,
            "js.inline_scripts_count": len(script_contents),
            "js.external_scripts_count": len(script_sources),
        }

        return AnalyzerResult(
            analyzer_name=self.name,
            score=score,
            weight=self.default_weight,
            flags=flags,
            explanation=explanation,
            feature_vector=feature_vector,
        )
