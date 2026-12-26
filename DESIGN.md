# Design

## World

A hiring visitor stands on the near sidewalk of a city street and looks across at four buildings: a brick library, a limestone bank with an emerald frieze, a fenced lot with a cyan hologram, and a brick loft with a half-open workshop. Brownstones close both edges. One real minute is one hour on the street, starting at 6:35 PM.

## Color

Sky, fog and light colours live in `src/scene/atmosphere.ts` as keyframes. Golden hour runs `#3a4e73`, `#8d7482`, `#f4a15d` from zenith to horizon. Night runs `#060b17` to `#13213d` and is never grey. Lamps and windows are warm. Cyan `#38d9ff` belongs to the hologram alone. HUD surfaces are `#181818` at 84%, unblurred.

## Type

Geist only, including the signs on the buildings.

## Layout

Home is one eye-level view with a 44 degree lens at 1.9m, 16.8m back. Narrower windows keep that camera position and widen the frame into the sky. Visitors walk 6.5m either way by drag, arrow or A/D keys, sideways scroll, or the arrows in the bottom pill (`src/diorama/stroll.ts`). Phones show about 9m and can walk further. Positions are in metres in `src/scene/layout.ts`, and every building stays inside its own X bounds.

## Performance

- Target: 60 FPS, under 80 draw calls on any single frame. No `backdrop-filter` over the canvas: re-blurring it cost more than any part of the scene. Bloom runs at half resolution. The 4x multisampled buffer uses packed HDR colour with no depth resolve, which more than halved its cost.
- Static geometry merges into one mesh per material (`src/scene/kit.ts`).
- The clock is a plain store read inside `useFrame`. React hears it once a second, for the HUD.
- The number of lights never changes. Only intensity does, because adding a light recompiles every material.
- Render resolution opens at the display's own ratio, up to 2, drops to what 60 FPS allows, and climbs back when there is room (`src/street/Pacing.tsx`).
- The sun and moon follow the clock (`src/scene/celestial.ts`). The shadow light shares their side and height but shines from the viewer's side of the street, because light from behind would leave every facade black.
- Trees and planters are built in `src/street/build/flora.ts`. Every leaf on the street is one instanced draw.

## Motion

The camera eases between landmarks. Cars keep their headway in two lanes. Walkers play their step at the rate that matches their ground speed, so feet never slide. Reduced motion stops traffic, walkers, clouds and camera travel.
