"""Shared in-process caching and ETag helpers for public read-heavy endpoints.

The production backend runs on a free Render instance without a separate Redis
service, so we use Django's configured LocMemCache with explicit invalidation
whenever an admin creates, updates, or deletes public content.
"""

from __future__ import annotations

import hashlib
import json
from typing import Any, Callable

from django.core.cache import cache
from rest_framework.response import Response

PUBLIC_CACHE_VERSION_KEY = "cyf:public:version"
PUBLIC_CACHE_TTL_SECONDS = 300


def get_public_cache_version() -> int:
    """Return the current generation number for public cached payloads."""
    version = cache.get(PUBLIC_CACHE_VERSION_KEY)
    if version is None:
        version = 1
        cache.set(PUBLIC_CACHE_VERSION_KEY, version, None)
    return int(version)


def invalidate_public_cache() -> None:
    """Invalidate every public cached response immediately after an admin write."""
    try:
        cache.incr(PUBLIC_CACHE_VERSION_KEY)
    except ValueError:
        cache.set(PUBLIC_CACHE_VERSION_KEY, 2, None)
    except Exception:
        cache.set(PUBLIC_CACHE_VERSION_KEY, get_public_cache_version() + 1, None)


def versioned_key(name: str) -> str:
    return f"cyf:public:v{get_public_cache_version()}:{name}"


def get_or_build(name: str, builder: Callable[[], Any], ttl: int = PUBLIC_CACHE_TTL_SECONDS) -> tuple[Any, str]:
    """Fetch a cached JSON-serializable payload and its stable weak ETag."""
    key = versioned_key(name)
    etag_key = f"{key}:etag"
    cached = cache.get(key)
    cached_etag = cache.get(etag_key)
    if cached is not None and cached_etag:
        return cached, cached_etag

    data = builder()
    raw = json.dumps(data, sort_keys=True, separators=(",", ":"), default=str).encode("utf-8")
    etag = f'W/"{hashlib.sha256(raw).hexdigest()[:20]}"'
    cache.set(key, data, ttl)
    cache.set(etag_key, etag, ttl)
    return data, etag


def public_etag_response(
    request,
    data: Any,
    etag: str | None = None,
    *,
    max_age: int = 0,
    stale_while_revalidate: int = 60,
) -> Response:
    """Return a JSON Response with ETag validation and safe revalidation headers.

    Using ``max-age=0, must-revalidate`` together with a strong/weak ETag ensures
    admin edits appear immediately on the next visit while unchanged payloads
    return a tiny ``304 Not Modified`` with zero database queries.
    """
    if not etag:
        raw = json.dumps(data, sort_keys=True, separators=(",", ":"), default=str).encode("utf-8")
        etag = f'W/"{hashlib.sha256(raw).hexdigest()[:20]}"'

    inm = (request.META.get("HTTP_IF_NONE_MATCH") or "").strip()
    cache_control = (
        f"public, max-age={max_age}, stale-while-revalidate={stale_while_revalidate}"
        if max_age > 0
        else "public, max-age=0, must-revalidate"
    )

    if inm and any(tag.strip() in (etag, "*") for tag in inm.split(",")):
        response = Response(status=304)
        response["ETag"] = etag
        response["Cache-Control"] = cache_control
        return response

    response = Response(data)
    response["ETag"] = etag
    response["Cache-Control"] = cache_control
    return response
