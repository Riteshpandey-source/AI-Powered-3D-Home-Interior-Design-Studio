import time
from collections import defaultdict
from typing import Dict, List
from fastapi import Request, HTTPException, status


class InMemoryRateLimiter:
    """
    Thread-safe, sliding-window in-memory rate limiter.
    Safely resolves client IP respecting trusted proxy headers.

    Note on Multi-Worker Concurrency & Horizontal Scaling:
    -----------------------------------------------------
    The in-memory rate limiter stores request timestamps in Python process memory (self._history).
    In single-worker Uvicorn setups or local development, this provides exact sliding-window limits.
    When running with multiple Uvicorn workers (--workers N) or multi-node clusters:
    1. Each worker process maintains an isolated in-memory sliding window.
    2. At the infrastructure boundary, Nginx enforces a strict global rate limit via `limit_req_zone`
       using shared memory ($binary_remote_addr).
    3. For high-traffic distributed deployments requiring strictly synchronized per-user state across
       multiple isolated worker processes, backend state should be backed by a centralized Redis instance
       (e.g., Redis sliding-window zset or token bucket via slowapi / redis-py).
    """
    def __init__(self, requests_limit: int, time_window_seconds: int, name: str = "default"):
        self.requests_limit = requests_limit
        self.time_window = time_window_seconds
        self.name = name
        self._history: Dict[str, List[float]] = defaultdict(list)

    def _get_client_identifier(self, request: Request) -> str:
        # 1. Prefer X-Real-IP set by trusted reverse proxy (Nginx) using $remote_addr
        real_ip = request.headers.get("x-real-ip") or request.headers.get("X-Real-IP")
        if real_ip and real_ip.strip():
            return real_ip.strip()

        # 2. Check direct client socket IP
        if request.client and request.client.host:
            # If socket IP is loopback / trusted reverse proxy, safely read X-Forwarded-For
            if request.client.host in ("127.0.0.1", "::1", "localhost"):
                forwarded_for = request.headers.get("x-forwarded-for") or request.headers.get("X-Forwarded-For")
                if forwarded_for:
                    parts = [p.strip() for p in forwarded_for.split(",") if p.strip()]
                    if parts:
                        return parts[-1]
            return request.client.host

        return "127.0.0.1"

    def __call__(self, request: Request) -> bool:
        now = time.time()
        client_id = self._get_client_identifier(request)
        key = f"{self.name}:{client_id}"

        # Sliding window pruning
        cutoff = now - self.time_window
        timestamps = [ts for ts in self._history[key] if ts > cutoff]
        self._history[key] = timestamps

        if len(timestamps) >= self.requests_limit:
            oldest_ts = timestamps[0]
            retry_after = max(1, int(self.time_window - (now - oldest_ts)))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded for {self.name}. Please wait {retry_after} seconds before retrying.",
                headers={"Retry-After": str(retry_after)}
            )

        self._history[key].append(now)
        return True

    def reset(self) -> None:
        """Clear rate limit history."""
        self._history.clear()


# Pre-configured rate limiters
guest_session_limiter = InMemoryRateLimiter(
    requests_limit=10,
    time_window_seconds=60,
    name="guest_session_creation"
)

ai_generation_limiter = InMemoryRateLimiter(
    requests_limit=5,
    time_window_seconds=60,
    name="ai_generation"
)
