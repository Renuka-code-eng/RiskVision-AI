"""Thread-safe in-memory TTL cache for market data quotes, indices, and OHLCV bars."""

import threading
import time
from typing import Any, Dict, Optional, Tuple


class MarketDataCacheService:
    """Bounded TTL cache preventing redundant external provider API calls."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._store: Dict[str, Tuple[float, Any]] = {}

    def get(self, key: str) -> Optional[Any]:
        now = time.monotonic()
        with self._lock:
            entry = self._store.get(key)
            if not entry:
                return None
            expires_at, value = entry
            if now >= expires_at:
                self._store.pop(key, None)
                return None
            return value

    def set(self, key: str, value: Any, ttl_seconds: float = 60.0) -> None:
        expires_at = time.monotonic() + ttl_seconds
        with self._lock:
            if len(self._store) > 512:
                # Evict oldest 128 items conservatively
                for old_key in list(self._store.keys())[:128]:
                    self._store.pop(old_key, None)
            self._store[key] = (expires_at, value)

    def clear(self) -> None:
        with self._lock:
            self._store.clear()


market_cache = MarketDataCacheService()
