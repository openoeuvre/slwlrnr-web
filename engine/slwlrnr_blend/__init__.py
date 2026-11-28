"""SLWLRNR blend pipeline.

Public surface:
    from slwlrnr_blend import (
        LocalDiffusersProvider,          # self-hosted / local (CUDA, MPS, CPU)
        FalBlendProvider,                # hosted: fal.ai
        ReplicateBlendProvider,          # hosted: Replicate
        BlendRequest, SourceImage, Tier,
        list_systems, get_system,
    )

All providers share the same `blend(request) -> BlendResult` interface, the
same natural-systems registry, and the same tier rules, so swapping backends
changes only where inference runs.
"""
from .config import LIMITS, MAX_SOURCES, MIN_SOURCES, MODEL
from .hosted import (
    FalBlendProvider,
    FalConfig,
    ReplicateBlendProvider,
    ReplicateConfig,
)
from .pipeline import LocalDiffusersProvider
from .provider import BlendProvider
from .systems import REGISTRY, get_system, list_systems
from .types import BlendRequest, BlendResult, SourceImage, Tier

__all__ = [
    "LocalDiffusersProvider",
    "FalBlendProvider",
    "FalConfig",
    "ReplicateBlendProvider",
    "ReplicateConfig",
    "BlendProvider",
    "BlendRequest",
    "BlendResult",
    "SourceImage",
    "Tier",
    "REGISTRY",
    "get_system",
    "list_systems",
    "MIN_SOURCES",
    "MAX_SOURCES",
    "LIMITS",
    "MODEL",
]

__version__ = "0.2.0"
