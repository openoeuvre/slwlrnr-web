"""Inference provider interface.

The rest of the app (API routes, web layer) talks to a BlendProvider and
never imports torch directly. That keeps the swap between "self-hosted GPU"
and "hosted GPU platform" a one-line change and keeps the web tier lean.

Implementations:
  - LocalDiffusersProvider (pipeline.py): runs diffusers on a local/attached
    GPU. This is the reference implementation and where the real blend logic
    lives.
  - A hosted provider (Modal / Replicate custom deployment / RunPod) would
    implement the same `blend` method by shipping the LocalDiffusersProvider
    logic to a GPU worker and calling it over the wire. The natural-systems
    registry and prompt-building stay shared, so only transport changes.
"""
from __future__ import annotations

from typing import Protocol

from .types import BlendRequest, BlendResult


class BlendProvider(Protocol):
    def blend(self, request: BlendRequest) -> BlendResult:
        ...
