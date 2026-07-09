from typing import Optional, Any
import json
from app.core.config import settings
from loguru import logger

class ThreatIntelCache:
    """
    Handles caching of threat intelligence metrics and analyzer results in Redis.
    Per-category TTL mappings ensure optimal cache lifetimes.
    """

    TTL_MAPPING = {
        "dns": 3600,             # 1 hour
        "whois": 86400,          # 24 hours
        "ssl": 3600,             # 1 hour
        "reputation": 1800,      # 30 minutes
        "blacklist": 900,        # 15 minutes
        "threatfeed": 21600,     # 6 hours
        "trusted": 604800,       # 7 days
    }

    @classmethod
    async def get(cls, category: str, key: str, cache_client=None) -> Optional[Any]:
        """Retrieve a value from cache under the specified category."""
        if not cache_client:
            return None
        try:
            full_key = f"phishguard:{category}:{key}"
            val = await cache_client.get(full_key)
            if val:
                logger.debug(f"[Cache] HIT category={category} key={key}")
                return json.loads(val)
            logger.debug(f"[Cache] MISS category={category} key={key}")
        except Exception as e:
            logger.warning(f"[Cache] Read failed: {e}")
        return None

    @classmethod
    async def set(cls, category: str, key: str, value: Any, cache_client=None) -> None:
        """Store a value in cache with the category's standard TTL."""
        if not cache_client:
            return
        try:
            full_key = f"phishguard:{category}:{key}"
            ttl = cls.TTL_MAPPING.get(category, 3600)
            await cache_client.setex(full_key, ttl, json.dumps(value))
            logger.debug(f"[Cache] SET category={category} key={key} TTL={ttl}")
        except Exception as e:
            logger.warning(f"[Cache] Write failed: {e}")
