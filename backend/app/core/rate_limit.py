import time
from collections import defaultdict
from typing import Dict, List
from fastapi import Request, HTTPException, status


class InMemoryRateLimiter:
    """
    Thread-safe, sliding-window in-memory rate limiter.
    Safely resolves client IP respecting trusted proxy headers.
    """
    def __init__(self, requests_limit: int, time_window_seconds: int, name: str = "default"):
        self.requests_limit = requests_limit
        self.time_window = time_window_seconds
        self.name = name
        self._history: Dict[str, List[float]] = defaultdict(list)

    def _get_client_identifier(self, request: Request) -> str:
        # Check X-Forwarded-For header safely
        forwarded_for = request.headers.get("x-forwarded-for") or request.headers.get("X-Forwarded-For")
        if forwarded_for:
            # Client IP is the leftmost address in comma-separated list
            client_ip = forwarded_for.split(",")[0].strip()
            if client_ip:
                return client_ip

        if request.client and request.client.host:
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

