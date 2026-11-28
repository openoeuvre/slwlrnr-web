"""High-resolution upscale stage (premium-only).

Kept as a separate, gated step: the free tier returns the base-resolution
blend, premium runs a second pass for a clean downloadable high-res version.

The default wires a Real-ESRGAN-style upscaler. Swap for a diffusion-based
upscaler (clarity / SUPIR-style) which tends to *add* plausible detail rather
than only sharpening — often nicer for these organic textures, at higher
cost/latency. The interface stays the same either way.
"""
from __future__ import annotations

from PIL import Image

from .config import MODEL, ModelConfig


class Upscaler:
    def __init__(self, config: ModelConfig = MODEL, scale: int = 4):
        self.config = config
        self.scale = scale
        self._model = None

    def _load(self):
        try:
            from RealESRGAN import RealESRGAN  # type: ignore
            import torch

            device = torch.device(self.config.device)
            model = RealESRGAN(device, scale=self.scale)
            model.load_weights(f"weights/{self.config.upscaler_model}.pth", download=True)
            self._model = model
        except Exception as exc:  # noqa: BLE001
            raise RuntimeError(
                "Upscaler backend not available. Install a Real-ESRGAN "
                "package (or wire a diffusion upscaler) and set "
                "SLWLRNR_UPSCALER. Original error: " + str(exc)
            ) from exc

    def upscale(self, image: Image.Image) -> Image.Image:
        if self._model is None:
            self._load()
        return self._model.predict(image.convert("RGB"))
