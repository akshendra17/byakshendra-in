# Street assets

| Command | Writes |
| --- | --- |
| `python3 scripts/download_assets.py` | tevy.dev models and the Basis transcoder |
| `python3 scripts/build_textures.py` | `/public/textures/street/*.webp`, built from Poly Haven scans |
| `python3 scripts/strip_people.py` | `/public/models/street/*.glb`, cut down to the clips in use |

## Textures

Colour maps are neutralised to grey, and the geometry kit tints them per vertex. One brick texture therefore serves every brick building.

| File | Poly Haven ID |
| --- | --- |
| `brick` | `red_brick` |
| `ashlar` | `sandstone_blocks_08` |
| `plain` | `concrete_wall_008` |
| `asphalt` | `asphalt_02` |

## Models

| File in `/public/models` | Source |
| --- | --- |
| `sedan`, `hatchback`, `suv`, `coupe`, `park-bench`, `city-bicycle`, `traffic-cone`, `through-wall-atm`, `ac-unit` | tevy.dev |
| `street/walker-man`, `street/walker-woman`, `street/reader` | Quaternius Ultimate Modular characters (CC0), via poly.pizza |

The tevy models use meshopt and KTX2. The crane, scaffolding, fence, lamps, mailbox, kiosk, barricades and workshop are built in code.
