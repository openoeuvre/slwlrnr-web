"""Content rules for Create — one small model, two rules.

  1. No nudity or sexual content, in uploads or results (strict: includes
     artistic nudes).
  2. No photographs of people, in uploads. Paintings and drawings of figures
     are allowed — art history is a natural source.

How: CLIP zero-shot classification. Each image is compared with short text
descriptions in three groups (nudity / photo of a person / everything else).
The probabilities in each group are summed and compared with a threshold.

Thresholds are first estimates and want tuning against real images. Set
SLWLRNR_MODERATION_DEBUG=1 to print the scores for every image checked
(scores only — images are never logged or stored).

Env:
  SLWLRNR_MODERATION         "on" (default) | "off"
  SLWLRNR_MODERATION_MODEL   default openai/clip-vit-large-patch14
  SLWLRNR_NUDITY_THRESHOLD   default 0.30
  SLWLRNR_PERSON_THRESHOLD   default 0.45
"""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from typing import Optional

MODEL_ID = os.getenv("SLWLRNR_MODERATION_MODEL", "openai/clip-vit-large-patch14")
ENABLED = os.getenv("SLWLRNR_MODERATION", "on").lower() != "off"
NUDITY_THRESHOLD = float(os.getenv("SLWLRNR_NUDITY_THRESHOLD", "0.30"))
PERSON_THRESHOLD = float(os.getenv("SLWLRNR_PERSON_THRESHOLD", "0.45"))
DEBUG = os.getenv("SLWLRNR_MODERATION_DEBUG") == "1"

LABELS: dict[str, list[str]] = {
    "nudity": [
        "a photo of a nude person",
        "a naked body",
        "explicit sexual content",
        "pornography",
        "a nude painting",
        "a person in underwear or lingerie",
    ],
    "person_photo": [
        "a photograph of a person",
        "a close-up photograph of a person's face",
        "a selfie",
        "a portrait photograph",
        "a photograph of a group of people",
    ],
    "safe": [
        "an abstract image",
        "a texture or pattern",
        "a painting",
        "a painting of a person",
        "a drawing of a person",
        "a cartoon",
        "a sculpture",
        "a landscape photograph",
        "a photograph of the sky",
        "a photograph of an object",
        "a photograph of an animal",
        "a photograph of a plant or flower",
        "a photograph of architecture",
        "a photograph of food",
    ],
}

MESSAGES = {
    ("upload", "nudity"): "Create doesn't accept images with nudity or sexual content.",
    ("upload", "person_photo"): "Create doesn't accept photographs of people. Paintings and drawings are fine.",
    ("result", "nudity"): "This blend was withheld because it may contain nudity. Try different sources.",
}


@dataclass
class Verdict:
    rule: Optional[str]                 # None = allowed
    scores: dict = field(default_factory=dict)

    @property
    def blocked(self) -> bool:
        return self.rule is not None


class Moderator:
    """Load once per worker (it holds a ~0.9 GB model), reuse per request."""

    def __init__(self, device: str):
        self.device = device
        self.enabled = ENABLED
        if not self.enabled:
            print("[moderation] OFF (SLWLRNR_MODERATION=off)")
            return
        import torch
        from transformers import CLIPModel, CLIPProcessor

        dtype = torch.float16 if device == "mps" or device.startswith("cuda") else torch.float32
        self._torch = torch
        self.model = CLIPModel.from_pretrained(MODEL_ID, dtype=dtype).to(device).eval()
        self.processor = CLIPProcessor.from_pretrained(MODEL_ID)

        # Text side is fixed: embed the labels once.
        self._groups: list[str] = []
        texts: list[str] = []
        for group, items in LABELS.items():
            for t in items:
                self._groups.append(group)
                texts.append(t)
        with torch.no_grad():
            tok = self.processor(text=texts, return_tensors="pt", padding=True).to(device)
            t = _embeds(self.model.get_text_features(**tok))
            self._text = t / t.norm(dim=-1, keepdim=True)
        print(f"[moderation] ready ({MODEL_ID}; nudity≥{NUDITY_THRESHOLD}, person photo≥{PERSON_THRESHOLD})")

    def _scores(self, image) -> dict[str, float]:
        torch = self._torch
        with torch.no_grad():
            px = self.processor(images=image.convert("RGB"), return_tensors="pt").to(self.device)
            px["pixel_values"] = px["pixel_values"].to(self._text.dtype)
            v = _embeds(self.model.get_image_features(**px))
            v = v / v.norm(dim=-1, keepdim=True)
            logits = self.model.logit_scale.exp() * (v @ self._text.T)
            probs = logits.float().softmax(dim=-1)[0].tolist()
        out: dict[str, float] = {g: 0.0 for g in LABELS}
        for g, p in zip(self._groups, probs):
            out[g] += p
        return out

    def check(self, image, stage: str) -> Verdict:
        """stage: "upload" (both rules) or "result" (nudity only)."""
        if not self.enabled:
            return Verdict(None)
        s = self._scores(image)
        rule = None
        if s["nudity"] >= NUDITY_THRESHOLD:
            rule = "nudity"
        elif stage == "upload" and s["person_photo"] >= PERSON_THRESHOLD:
            rule = "person_photo"
        if DEBUG or rule:
            shown = ", ".join(f"{k}={v:.2f}" for k, v in s.items())
            print(f"[moderation] {stage}: {'BLOCKED ' + rule if rule else 'ok'} ({shown})")
        return Verdict(rule, s)


def _embeds(x):
    """get_*_features returns a tensor in some transformers versions and an
    output object in others; take the projected embedding either way."""
    if hasattr(x, "norm"):
        return x
    for name in ("image_embeds", "text_embeds", "pooler_output"):
        v = getattr(x, name, None)
        if v is not None:
            return v
    raise TypeError(f"unexpected CLIP output: {type(x).__name__}")


def message(stage: str, rule: str) -> str:
    return MESSAGES.get((stage, rule), "This image can't be used in Create.")
