# Dice Avalanche integration

Dice Avalanche is adapted for the HitchHub Tech About page. The source credits Originkit and Luis Bizarro. [Original experiment](https://dice.bizar.ro/)

## Preserved source

The geometry, WebGPU renderer, physics implementation, numeral atlas generation and all five WGSL blocks are retained. An automated comparison confirmed `RENDER_WGSL`, `PHYSICS_WGSL`, `REORDER_WGSL`, `AO_WGSL` and `BLUR_WGSL` match the supplied source exactly after newline normalization. Performance measurements in upstream comments describe upstream experiments, not a new benchmark of this site.

## Host adaptations

- Removed the Framer import and `addPropertyControls` editor registration.
- Removed remote Inter stylesheet injection. Numerals use local/system Arial; no external font request is made by this widget.
- Removed device-orientation events and sensor permission requests. Pointer interactions stay inside the tray, and Enter/Space or the existing Roll button trigger the original physics/recolour actions.
- Hard cap of 48 dice, responsive six-row configuration, 1.2-million-pixel render cap, 1024-pixel shadow map and capped pixel ratios. No new runtime dependencies.
- The host loads the renderer as a separate local chunk after the widget first becomes active, only when online, motion is allowed and WebGPU is available.
- The existing five CSS cubes are the SSR, unsupported, reduced-motion and offline fallback. They remain available during setup and are hidden only after GPU warm-up, a visible intro interval, submitted GPU work and two presentation animation frames.
- Adapter/context/pipeline/device/render failures return to the CSS fallback without an automatic device-retry loop. The source still parks after settling and while offscreen. Hidden/background windows also park it.
- Existing observers, animation frames, timers and event listeners are cleaned up; GPU resources/device and the presentation context are released on unmount. Window-shake polling is disabled by the host configuration.

## Static side-effect audit

The integrated module has no fetch, beacon, WebSocket, storage, remote-font injection, Framer runtime, device-orientation listener or sensor permission request. Its remaining effects are local canvas/atlas creation, WebGPU allocation and submission, widget pointer/keyboard listeners, responsive observers, visibility/focus listeners and bounded animation/timer work. It does not send user data.

Supplied source SHA256 after newline normalization: `f8e41fe1ca9dc3071f40e280f1e343c41697f68e37ad4294e04b186059ea26e4`.

Integrated source SHA256 after newline normalization: `b26056094aa72da24e9664a8983d78d5fd6fab7d1eb8805f5a0dcbdc9a33d867`.
