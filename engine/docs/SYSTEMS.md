# Natural systems

Defined in `engine/slwlrnr_blend/systems.py` — the only place they live.

| # | Key | Name | Grammar | ip_scale | Tier |
|---|---|---|---|---|---|
| 00 | `signature` | Signature Blend | balanced painterly fusion | 0.60 | Free |
| 01 | `reaction_diffusion` | Reaction–Diffusion | Turing spots, stripes, labyrinths | 0.45 | Studio |
| 02 | `fluid_dynamics` | Fluid Dynamics | turbulence, marbling, smoke | 0.50 | Studio |
| 03 | `dendritic` | Dendritic Growth | veins, rivers, lightning, crystal | 0.42 | Studio |
| 04 | `cellular` | Cellular / Voronoi | foam, cracked earth, cells | 0.50 | Studio |
| 05 | `phyllotaxis` | Phyllotaxis | golden-ratio spirals, shells | 0.52 | Studio |
| 06 | `mycelial` | Mycelial Network | fungal threads, slime-mold paths | 0.45 | Studio |
| 07 | `cymatics` | Cymatic Resonance | Chladni figures, radial symmetry | 0.50 | Studio |
| 08 | `ferrofluid` | Ferrofluid Fields | magnetic spikes, field lines | 0.45 | Studio |
| 09 | `mineral_banding` | Mineral Banding | agate and geode banding | 0.50 | Studio |

## Tuning

- **`ip_scale`** is the main dial: lower lets the sources dissolve into the pattern, higher keeps them recognizable (range about 0.35–0.75).
- **`steps` / `guidance`** are set per system; fine-structure systems (dendritic, reaction–diffusion) use more steps.
- **`lora`** is an optional fine-tune slot per system, unused so far. Training one per system is the path to a stronger, more ownable look.
- Notes from testing: ferrofluid can turn muddy, so try lowering `ip_scale` toward 0.40; mineral banding works best with sources that differ in tone; cymatics can feel rigid, so raise `ip_scale` slightly.

## Adding a system

Add a `NaturalSystem(...)` entry to `_SYSTEMS` in `systems.py`. It appears in
the Create catalogue automatically (via `/systems`), as a Studio system. To
test it in Colab, add the same entry to the `SYSTEMS` dict in the notebook.
