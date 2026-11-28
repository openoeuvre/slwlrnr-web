"""Core data types for the SLWLRNR blend pipeline.

Everything the rest of the package passes around is defined here so the
inference layer, the style registry, and any API/web layer above it all
speak the same vocabulary.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Optional

from PIL import Image


class Tier(str, Enum):
    """Product tier. Gates batch size, system selection, and upscaling."""
    FREE = "free"
    PREMIUM = "premium"


@dataclass
class SourceImage:
    """One uploaded image plus how strongly it should pull on the blend.

    `weight` is relative, not absolute — weights are normalized across the
    2-3 sources before conditioning, so [1, 1] and [2, 2] behave identically
    while [2, 1] makes the first image dominate.
    """
    image: Image.Image
    weight: float = 1.0


@dataclass
class BlendRequest:
    """A single blend job.

    sources:   2 or 3 SourceImage objects (validated in the pipeline).
    system:    key into the natural-systems registry (e.g. "reaction_diffusion").
               For the free tier this is forced to the signature system.
    prompt:    optional extra direction from the artist, appended to the
               system's own style vocabulary.
    tier:      FREE or PREMIUM. Controls num_images and upscaling ceilings.
    num_images: how many variations to render (1 for free, up to 4 premium).
    seed:      set for reproducibility; None = random each call.
    upscale:   premium-only high-res second pass.
    """
    sources: list[SourceImage]
    system: str = "signature"
    prompt: Optional[str] = None
    tier: Tier = Tier.FREE
    num_images: int = 1
    seed: Optional[int] = None
    upscale: bool = False


@dataclass
class BlendResult:
    """Output of a blend job."""
    images: list[Image.Image]
    system: str
    seed: int
    prompt_used: str
    upscaled: bool = False
    meta: dict = field(default_factory=dict)
