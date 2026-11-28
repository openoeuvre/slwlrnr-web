"""The natural-systems style registry.

This is the artistic soul of SLWLRNR. Each entry defines a visual grammar
drawn from a real natural process, expressed as prompt vocabulary plus the
inference knobs that make that grammar read on the canvas.

Design intent:
  - `prompt`          steers the aesthetic toward the system's characteristic
                      forms without naming subjects (we want abstraction, not
                      "a photo of coral").
  - `negative`        suppresses the failure modes that particular system is
                      prone to (e.g. faces creeping into cellular textures).
  - `ip_scale`        how strongly the uploaded images survive the transform.
                      Lower = more dissolved into the pattern, higher = the
                      sources stay legible. This is the main "how abstract"
                      dial and it differs by system.
  - `guidance`/`steps` per-system defaults; some grammars want more steps to
                      resolve fine structure (dendritic, reaction-diffusion).
  - `lora` / `lora_weight`  optional fine-tune to push a system harder than a
                      prompt alone can. Left as None until you train them —
                      the prompts carry the look on their own to start.

To add a system: append a NaturalSystem and it becomes selectable in the
premium model picker automatically.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

# A shared negative baseline. System-specific negatives are appended to this.
_BASE_NEGATIVE = (
    "text, watermark, signature, logo, frame, border, "
    "low quality, jpeg artifacts, oversaturated, garish"
)


@dataclass(frozen=True)
class NaturalSystem:
    key: str
    name: str
    description: str
    prompt: str
    negative: str = ""
    ip_scale: float = 0.55
    guidance: float = 6.0
    steps: int = 34
    lora: Optional[str] = None
    lora_weight: float = 0.8

    def full_negative(self) -> str:
        extra = f", {self.negative}" if self.negative else ""
        return _BASE_NEGATIVE + extra


# Ordered — first item is a sensible default for the picker.
_SYSTEMS: list[NaturalSystem] = [
    NaturalSystem(
        key="signature",
        name="Signature Blend",
        description="The house style: a balanced, painterly fusion. The free-tier default.",
        prompt=(
            "abstract painterly fusion of the source forms, organic flowing "
            "structure, natural emergent pattern, luminous depth, "
            "harmonious palette, gallery-quality abstraction, fine grain detail"
        ),
        negative="figurative, recognizable objects, literal collage",
        ip_scale=0.6,
        guidance=6.0,
        steps=34,
    ),
    NaturalSystem(
        key="reaction_diffusion",
        name="Reaction–Diffusion",
        description="Turing patterns — spots, stripes, and labyrinths that self-organize.",
        prompt=(
            "reaction-diffusion turing patterns, self-organizing spots and "
            "labyrinthine stripes, biochemical texture, intricate meandering "
            "channels, microscopic emergent structure, high detail"
        ),
        negative="faces, figures, flat solid regions",
        ip_scale=0.45,
        guidance=6.5,
        steps=40,
    ),
    NaturalSystem(
        key="fluid_dynamics",
        name="Fluid Dynamics",
        description="Turbulence and marbling — smoke, ink, and flow fields.",
        prompt=(
            "turbulent fluid dynamics, swirling marbled ink, smoke and vapor "
            "flow fields, vortices and eddies, silken laminar streaks, "
            "iridescent suspension, motion frozen in liquid"
        ),
        negative="hard edges, geometric shapes, rigid structure",
        ip_scale=0.5,
        guidance=5.5,
        steps=32,
    ),
    NaturalSystem(
        key="dendritic",
        name="Dendritic Growth",
        description="Branching networks — veins, rivers, lightning, crystal.",
        prompt=(
            "dendritic branching growth, fractal veins and tributaries, "
            "crystalline ramification, lightning-like filaments spreading "
            "through the plane, delicate recursive structure, high fidelity"
        ),
        negative="solid blocks, smooth gradients only, blur",
        ip_scale=0.42,
        guidance=6.5,
        steps=42,
    ),
    NaturalSystem(
        key="cellular",
        name="Cellular / Voronoi",
        description="Packed cells — foam, cracked earth, dragonfly wings.",
        prompt=(
            "voronoi cellular tessellation, packed organic cells, foam and "
            "bubble membranes, cracked-earth partitioning, translucent walls "
            "between chambers, natural space-filling structure"
        ),
        negative="faces, perfect regular grid, mechanical repetition",
        ip_scale=0.5,
        guidance=6.0,
        steps=34,
    ),
    NaturalSystem(
        key="phyllotaxis",
        name="Phyllotaxis",
        description="Spiral order — sunflowers, shells, and golden-ratio packing.",
        prompt=(
            "phyllotaxis spiral arrangement, golden-ratio seed packing, "
            "logarithmic shell spirals, radiating fibonacci florets, "
            "concentric organic order, luminous natural geometry"
        ),
        negative="chaotic noise, asymmetric mess, harsh contrast",
        ip_scale=0.52,
        guidance=6.0,
        steps=36,
    ),
    NaturalSystem(
        key="mycelial",
        name="Mycelial Network",
        description="Living networks — fungal threads, slime-mold pathways, roots.",
        prompt=(
            "mycelial network, threadlike hyphae weaving through substrate, "
            "slime-mold foraging pathways, root-like anastomosing filaments, "
            "soft bioluminescent nodes, organic connective web"
        ),
        negative="solid fill, geometric lattice, sharp digital lines",
        ip_scale=0.45,
        guidance=6.0,
        steps=38,
    ),
    NaturalSystem(
        key="cymatics",
        name="Cymatic Resonance",
        description="Standing waves — Chladni figures and vibrational nodal symmetry.",
        prompt=(
            "cymatic standing-wave resonance, chladni figure nodal lines, "
            "symmetric vibrational geometry, concentric interference rings, "
            "fine particulate gathering along wave nodes, resonant radial "
            "symmetry, luminous precision"
        ),
        negative="asymmetric chaos, random noise, muddy blur",
        ip_scale=0.5,
        guidance=6.5,
        steps=38,
    ),
    NaturalSystem(
        key="ferrofluid",
        name="Ferrofluid Fields",
        description="Magnetic fields — iron-filing field lines and self-assembling spikes.",
        prompt=(
            "ferrofluid magnetic field structures, iron-filing field lines "
            "arcing between poles, spiked peaks and ridged labyrinth, "
            "self-assembling metallic spikes, viscous magnetic sculpture, "
            "dark iridescent sheen, sharp emergent order"
        ),
        negative="fur, hair, faces, soft blur, flat empty background",
        ip_scale=0.45,
        guidance=6.5,
        steps=38,
    ),
    NaturalSystem(
        key="mineral_banding",
        name="Mineral Banding",
        description="Agate and geode — concentric translucent mineral layers.",
        prompt=(
            "banded agate mineral cross-section, concentric translucent geode "
            "layers, botryoidal mineral growth, undulating stratified bands of "
            "color, crystalline druzy centers, luminous gemstone depth, "
            "polished lapidary detail"
        ),
        negative="flat solid regions, harsh digital edges, text, dull matte",
        ip_scale=0.5,
        guidance=6.0,
        steps=36,
    ),
]

REGISTRY: dict[str, NaturalSystem] = {s.key: s for s in _SYSTEMS}

# The system the free tier is locked to.
SIGNATURE_KEY = "signature"


def get_system(key: str) -> NaturalSystem:
    if key not in REGISTRY:
        raise KeyError(
            f"Unknown natural system '{key}'. "
            f"Available: {', '.join(REGISTRY)}"
        )
    return REGISTRY[key]


def list_systems(include_signature: bool = True) -> list[NaturalSystem]:
    """Systems for the premium picker. The signature style can be hidden
    from the picker since it's the free default."""
    return [
        s for s in _SYSTEMS
        if include_signature or s.key != SIGNATURE_KEY
    ]
