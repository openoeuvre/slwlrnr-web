"""Pure helpers shared by every BlendProvider (local + hosted).

Keeping tier gating, system resolution, prompt building, and weight
normalization here means all providers enforce the same rules — you can't
have the hosted path quietly allow system selection on the free tier while
the local path forbids it.
"""
from __future__ import annotations

from .config import LIMITS, MAX_SOURCES, MIN_SOURCES
from .systems import NaturalSystem, SIGNATURE_KEY, get_system
from .types import BlendRequest, SourceImage, Tier


def validate_sources(sources: list[SourceImage]) -> None:
    n = len(sources)
    if n < MIN_SOURCES or n > MAX_SOURCES:
        raise ValueError(
            f"Blend requires between {MIN_SOURCES} and {MAX_SOURCES} "
            f"images; got {n}."
        )
    if any(s.weight <= 0 for s in sources):
        raise ValueError("Source weights must be positive.")


def resolve_system(request: BlendRequest) -> NaturalSystem:
    # Free tier is locked to the signature style regardless of what was
    # requested — the picker is a premium feature.
    if request.tier == Tier.FREE and not LIMITS.free_can_select_system:
        return get_system(SIGNATURE_KEY)
    return get_system(request.system)


def resolve_num_images(request: BlendRequest) -> int:
    ceiling = (
        LIMITS.premium_max_images
        if request.tier == Tier.PREMIUM
        else LIMITS.free_max_images
    )
    return max(1, min(request.num_images, ceiling))


def can_upscale(request: BlendRequest) -> bool:
    if request.tier == Tier.PREMIUM:
        return request.upscale
    return request.upscale and LIMITS.free_can_upscale


def build_prompt(system: NaturalSystem, extra: str | None) -> str:
    if extra and extra.strip():
        return f"{system.prompt}, {extra.strip()}"
    return system.prompt


def normalize_weights(weights: list[float]) -> list[float]:
    total = sum(weights)
    if total <= 0:
        raise ValueError("Sum of source weights must be positive.")
    return [w / total for w in weights]
