"""Configuration for the blend pipeline.

Model identifiers are deliberately NOT hardcoded deep in the pipeline — they
live here and are env-overridable, because the best base model / IP-Adapter /
upscaler shifts frequently. Validate these against what's current when you
deploy; the pipeline logic does not depend on any specific one.
"""
from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass
class ModelConfig:
    # SDXL-family base checkpoint. Swap for a Flux/other base by changing the
    # pipeline class in pipeline.py; the API here stays the same.
    base_model: str = os.getenv(
        "SLWLRNR_BASE_MODEL",
        "stabilityai/stable-diffusion-xl-base-1.0",
    )
    # IP-Adapter weights. "plus" variants preserve source structure better,
    # which is what we want for a *blend* (vs. loose style transfer).
    ip_adapter_repo: str = os.getenv("SLWLRNR_IPA_REPO", "h94/IP-Adapter")
    ip_adapter_subfolder: str = os.getenv("SLWLRNR_IPA_SUBFOLDER", "sdxl_models")
    ip_adapter_weight: str = os.getenv(
        "SLWLRNR_IPA_WEIGHT",
        "ip-adapter-plus_sdxl_vit-h.safetensors",
    )
    # Image encoder used to embed the uploaded images.
    image_encoder_subfolder: str = os.getenv(
        "SLWLRNR_IMG_ENCODER_SUBFOLDER", "models/image_encoder"
    )
    # Upscaler model id (Real-ESRGAN / clarity / SUPIR-style). Consumed by
    # upscale.py — kept here so all model refs live in one place.
    upscaler_model: str = os.getenv(
        "SLWLRNR_UPSCALER", "RealESRGAN_x4plus"
    )
    device: str = os.getenv("SLWLRNR_DEVICE", "cuda")
    # Output resolution before optional upscale.
    width: int = int(os.getenv("SLWLRNR_WIDTH", "1024"))
    height: int = int(os.getenv("SLWLRNR_HEIGHT", "1024"))


@dataclass
class TierLimits:
    free_max_images: int = 1
    premium_max_images: int = 4
    free_can_select_system: bool = False
    free_can_upscale: bool = False


MODEL = ModelConfig()
LIMITS = TierLimits()

# Upload constraints from the product spec.
MIN_SOURCES = 2
MAX_SOURCES = 3
