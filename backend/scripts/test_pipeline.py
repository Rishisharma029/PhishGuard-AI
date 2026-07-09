"""
PhishGuard AI — Analysis Pipeline Diagnostic Script
====================================================
Run from the `backend/` directory:
    python scripts/test_pipeline.py

Tests the full pluggable analysis engine + risk pipeline against 3 URLs
without requiring a live database or Redis connection.
"""
import sys
import os
import asyncio

# Force UTF-8 output on Windows to avoid cp1252 encoding errors
if sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

# Ensure the backend/ directory is on the path so `app.*` imports resolve
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# ── Import analyzers to trigger @AnalyzerRegistry.register decorators ────────
import app.features.scanner.analysis.url_analyzer        # noqa: F401
import app.features.scanner.analysis.domain_analyzer     # noqa: F401
import app.features.scanner.analysis.dns_analyzer        # noqa: F401
import app.features.scanner.analysis.ssl_analyzer        # noqa: F401
import app.features.scanner.analysis.html_analyzer       # noqa: F401
import app.features.scanner.analysis.javascript_analyzer # noqa: F401
import app.features.scanner.analysis.redirect_analyzer   # noqa: F401

from app.features.scanner.analysis.registry import AnalysisEngine
from app.features.scanner.risk_pipeline import (
    RiskEngine, ConfidenceEngine, SeverityEngine,
    RecommendationEngine, ExplainabilityEngine,
)
from urllib.parse import urlparse

# ── Pipeline engine instances ─────────────────────────────────────────────────
engine      = AnalysisEngine()
risk_eng    = RiskEngine()
conf_eng    = ConfidenceEngine()
sev_eng     = SeverityEngine()
rec_eng     = RecommendationEngine()
exp_eng     = ExplainabilityEngine()

# ── Test URLs ─────────────────────────────────────────────────────────────────
TEST_URLS = [
    "https://fastapi.tiangolo.com",
    "https://paypal-login-secure.example",
    "http://paypa1-verify-account.xyz/login/secure/wp-login.php?redirect=http://evil.com",
]

SEP = "-" * 72


def extract_domain(url: str) -> str:
    try:
        parsed = urlparse(url if url.startswith("http") else f"http://{url}")
        return parsed.hostname or url
    except Exception:
        return url


async def run_test(url: str) -> None:
    domain  = extract_domain(url)
    results = await engine.run(url, domain, cache_client=None)

    risk_score  = risk_eng.compute(results)
    confidence  = conf_eng.compute(results)
    severity    = sev_eng.compute(risk_score)
    status      = sev_eng.to_status(severity)
    explanation = exp_eng.compute(results, risk_score, severity)
    recommendations = rec_eng.compute(severity, [f for r in results for f in r.flags])

    print(SEP)
    print(f"  URL       : {url}")
    print(f"  Domain    : {domain}")
    print(f"  [ok] Risk Score: {risk_score}/100")
    print(f"  [ok] Severity  : {severity}  ({status.upper()})")
    print(f"  [ok] Confidence: {confidence}")
    print()

    # Per-analyzer breakdown
    print("  -- Analyzer Results -----------------------------------------")
    for r in results:
        status_icon = "OK" if r.score < 20 else ("!" if r.score < 60 else "XX")
        print(f"  {status_icon} [{r.analyzer_name:<24}] score={r.score:5.1f}  weight={r.weight:.2f}")
        for flag in r.flags:
            print(f"       -> {flag}")
    print()

    # Explanation
    print("  -- AI Explanation -------------------------------------------")
    for line in explanation.split("\n"):
        print(f"  {line}")
    print()

    # Recommendations
    print("  -- Recommendations ------------------------------------------")
    for rec in recommendations:
        print(f"  * {rec}")
    print()


async def main():
    print(SEP)
    print("  PhishGuard AI - Pipeline Diagnostic Test")
    print(f"  Testing {len(TEST_URLS)} URLs across 7 registered analyzers")
    print(SEP)

    for url in TEST_URLS:
        await run_test(url)

    print(SEP)
    print("  All tests complete.")
    print(SEP)


if __name__ == "__main__":
    asyncio.run(main())
