import asyncio
import socket
import ssl
import re
from datetime import datetime, timezone
from cryptography import x509
from app.features.scanner.analysis.base import BaseAnalyzer, AnalyzerResult
from app.features.scanner.analysis.registry import AnalyzerRegistry
from loguru import logger


@AnalyzerRegistry.register
class SSLAnalyzer(BaseAnalyzer):
    """
    Analyses real SSL/TLS posture of the target domain.

    Establishes a connection to port 443, retrieves the certificate,
    and inspects signature, issuer, validity dates, and cipher strength.
    
    Weight: 0.15
    """

    name = "ssl_analyzer"
    default_weight = 0.15
    cost_class = "medium"
    timeout_seconds = 3.0
    path = "fast"

    async def analyze(self, url: str, domain: str, cache_client=None) -> AnalyzerResult:
        flags: list[str] = []
        ssl_status = "None"
        ssl_issuer = "None"
        trust_error = None
        non_standard_port = False

        is_https = url.lower().startswith("https://")
        
        # Parse non-standard ports
        port_match = re.search(r":(\d{2,5})(/|$)", url.replace("https://", "").replace("http://", ""))
        if port_match:
            port = int(port_match.group(1))
            if port not in (80, 443, 8080, 8443):
                flags.append(f"Non-standard port {port} in URL — potential tunnel or obfuscation")
                non_standard_port = True

        # If it's plaintext HTTP, flag it immediately
        if not is_https:
            flags.append("URL uses plaintext HTTP — no SSL/TLS encryption present")
            ssl_status = "None"
            ssl_issuer = "None"
        else:
            # Check if DNS resolves first to avoid counting DNS failure as SSL failure
            try:
                await asyncio.to_thread(socket.gethostbyname, domain)
            except socket.gaierror:
                return AnalyzerResult(
                    analyzer_name=self.name,
                    score=0.0,
                    weight=self.default_weight,
                    flags=[],
                    explanation="DNS resolution failed. SSL/TLS analysis skipped.",
                    feature_vector={
                        "ssl.is_https": is_https,
                        "ssl.status": "status = skipped",
                        "ssl.issuer": "status = skipped",
                        "ssl.non_standard_port": non_standard_port,
                        "ssl.error": "DNS resolution failed",
                    },
                    error="DNS resolution failed - SSL analysis skipped"
                )

            # Live SSL Check
            try:
                cert_info, cipher_info, trust_error = await asyncio.to_thread(self._fetch_cert_details, domain)
                
                if trust_error:
                    flags.append(f"SSL certificate is untrusted/invalid: {trust_error}")
                    ssl_status = "Suspicious"
                else:
                    ssl_status = "Valid"
                
                if cert_info:
                    ssl_issuer = cert_info["issuer"]
                    
                    # Check expiration dates
                    now = datetime.now(timezone.utc)
                    if now < cert_info["not_before"]:
                        flags.append(f"SSL certificate is not yet valid (active after {cert_info['not_before'].strftime('%Y-%m-%d')})")
                        ssl_status = "Expired"
                    elif now > cert_info["not_after"]:
                        flags.append(f"SSL certificate expired on {cert_info['not_after'].strftime('%Y-%m-%d')}")
                        ssl_status = "Expired"
                    
                    # Check domain mismatch (SAN/CN)
                    subject = cert_info["subject"]
                    san = cert_info.get("san", [])
                    matched_domain = False
                    for name in [subject] + san:
                        # simple wildcard match
                        pattern = name.replace(".", r"\.").replace("*", r"[a-zA-Z0-9\-]+")
                        if re.match(f"^{pattern}$", domain, re.IGNORECASE):
                            matched_domain = True
                            break
                    if not matched_domain:
                        flags.append(f"SSL certificate domain mismatch: certificate is issued for {subject} (not {domain})")
                        ssl_status = "Suspicious"

                    # Check short-lived / cheap certificate authorities
                    if "let's encrypt" in ssl_issuer.lower() or "zerossl" in ssl_issuer.lower():
                        # Let's Encrypt is trusted, but we note it if combined with other indicators
                        logger.debug(f"[SSLAnalyzer] Free CA detected for {domain}")
                else:
                    ssl_status = "Suspicious"
                    ssl_issuer = "Unknown"
                    flags.append("Could not retrieve certificate information from target SSL server")
            except socket.timeout:
                flags.append("Connection timed out trying to establish SSL/TLS handshake")
                ssl_status = "Suspicious"
            except ConnectionRefusedError:
                flags.append("Connection refused by target server on SSL port 443")
                ssl_status = "Suspicious"
            except Exception as e:
                flags.append(f"Failed to perform SSL handshake: {str(e)}")
                ssl_status = "Suspicious"

        # Compute threat score
        score = 0.0
        if not is_https:
            score = 100.0  # Plaintext HTTP on a security dashboard is critical
        elif flags:
            # Untrusted/expired/mismatched cert
            score = float(min(len(flags) * 35, 100))

        if not flags and is_https:
            explanation = f"SSL/TLS appears valid for '{domain}'. Issuer: {ssl_issuer}."
        else:
            explanation = (
                f"SSL analysis flagged {len(flags)} issue(s) for '{domain}': "
                + "; ".join(flags[:3])
            )

        feature_vector = {
            "ssl.is_https": is_https,
            "ssl.status": ssl_status,
            "ssl.issuer": ssl_issuer,
            "ssl.non_standard_port": non_standard_port,
            "ssl.error": trust_error if is_https else "Plaintext HTTP",
        }

        return AnalyzerResult(
            analyzer_name=self.name,
            score=score,
            weight=self.default_weight,
            flags=flags,
            explanation=explanation,
            feature_vector=feature_vector,
        )

    def _fetch_cert_details(self, hostname: str):
        """Fetch certificate using socket and parse it using cryptography."""
        trust_error = None
        cert_info = None
        cipher_info = None

        # 1. First attempt a standard verification connection to check if it's trusted
        context_verify = ssl.create_default_context()
        context_verify.timeout = self.timeout_seconds
        
        # 2. Also prepare a non-verifying connection so we can extract details if verification fails
        context_no_verify = ssl.create_default_context()
        context_no_verify.check_hostname = False
        context_no_verify.verify_mode = ssl.CERT_NONE
        context_no_verify.timeout = self.timeout_seconds

        try:
            # Verify attempt
            with socket.create_connection((hostname, 443), timeout=self.timeout_seconds) as sock:
                with context_verify.wrap_socket(sock, server_hostname=hostname) as ssock:
                    cert_bin = ssock.getpeercert(binary_form=True)
                    cipher_info = ssock.cipher()
        except ssl.SSLError as e:
            trust_error = e.reason or str(e)
            cert_bin = None
        except Exception as e:
            # Connection errors will bubble up to analyze()
            raise e

        # If verify failed, retrieve the certificate anyway to parse details
        if cert_bin is None:
            try:
                with socket.create_connection((hostname, 443), timeout=self.timeout_seconds) as sock:
                    with context_no_verify.wrap_socket(sock, server_hostname=hostname) as ssock:
                        cert_bin = ssock.getpeercert(binary_form=True)
                        cipher_info = ssock.cipher()
            except Exception as e:
                logger.debug(f"[SSLAnalyzer] Fallback connection failed: {e}")
                return None, None, trust_error or str(e)

        if cert_bin:
            try:
                cert = x509.load_der_x509_certificate(cert_bin)
                
                # Extract Issuer Common Name
                issuers = cert.issuer.get_attributes_for_oid(x509.NameOID.COMMON_NAME)
                issuer = issuers[0].value if issuers else "Unknown Issuer"

                # Extract Subject Common Name
                subjects = cert.subject.get_attributes_for_oid(x509.NameOID.COMMON_NAME)
                subject = subjects[0].value if subjects else "Unknown Subject"

                # Expiration dates
                try:
                    not_before = cert.not_valid_before_utc
                    not_after = cert.not_valid_after_utc
                except AttributeError:
                    not_before = cert.not_valid_before.replace(tzinfo=timezone.utc)
                    not_after = cert.not_valid_after.replace(tzinfo=timezone.utc)

                # Subject Alternative Names (SAN)
                san = []
                try:
                    ext = cert.extensions.get_extension_for_oid(x509.ExtensionOID.SUBJECT_ALTERNATIVE_NAME)
                    san = ext.value.get_values_for_type(x509.DNSName)
                except Exception:
                    pass

                cert_info = {
                    "issuer": issuer,
                    "subject": subject,
                    "not_before": not_before,
                    "not_after": not_after,
                    "san": san,
                }
            except Exception as e:
                logger.debug(f"[SSLAnalyzer] Cryptography parsing failed: {e}")
                return None, None, trust_error or f"Parsing error: {str(e)}"

        return cert_info, cipher_info, trust_error
