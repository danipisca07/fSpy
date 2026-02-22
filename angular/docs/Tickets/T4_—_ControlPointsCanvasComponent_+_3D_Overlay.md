# T4 — ControlPointsCanvasComponent + 3D Overlay

## Goal

Implement the interactive Konva.js canvas that renders the background image, all draggable control points, and the 3D overlay (axes, box, grid floors). This is the largest and most complex ticket.

## Scope

### Canvas setup
- A Konva `Stage` sized to fill the container, with two layers: `imageLayer` (background image) and `controlLayer` (all interactive elements)
- The background image is rendered at aspect-ratio-preserving scale, centred in the container
- An Angular `effect()` watches `imageState` and redraws the image layer when the URL changes
- Coordinate conversion utilities: pixel ↔ relative (image-plane) coordinates, matching fSpy's `CoordinatesUtil`

### Control points — Full 2VP mode (Rectangle mode OFF)
- **8 draggable `Circle` nodes**: 4 for VP1 (2 segments × 2 endpoints), 4 for VP2 (2 segments × 2 endpoints)
- **4 `Line` nodes** connecting each segment's endpoints
- **Dashed extension lines** from each segment to the computed vanishing point (from `solverResult`)
- VP1 nodes/lines coloured per `palette.ts` VP1 colour; VP2 per VP2 colour

### Control points — Rectangle mode ON
- Only the **4 VP1 `Circle` nodes** are visible and draggable
- VP2 nodes and lines are hidden
- The 4 VP1 points represent the corners of the rectangle; VP2 is derived automatically

### Additional control points
- **Origin `Rect` node** — always visible when image is loaded; draggable; calls `CalibrationStateService.setOrigin()`
- **Principal point `Circle`** — visible only when principal point mode is `Manual`; draggable; calls `setPrincipalPoint()`
- **Third VP control** — two-segment control (4 points) visible only when principal point mode is `FromThirdVanishingPoint`

### Drag interaction
- All Konva drag events call the corresponding `CalibrationStateService` mutator
- Positions are converted from Konva pixel space to relative image-plane coordinates before writing to the service
- An Angular `effect()` watches all relevant signals and imperatively updates Konva node positions (for external state changes, e.g. reset)

### Magnifying glass
- On `Shift + drag` of any control point, a magnifying glass overlay appears (HTML element positioned over the canvas), showing a zoomed crop of the image around the drag point — matching fSpy's `magnifying-glass.tsx` behaviour

### 3D Overlay
- Rendered as Konva `Line` nodes on the `controlLayer`
- Driven by `solverResult` and `globalSettings.overlay3DGuide`
- Implements the same projection logic as fSpy's `overlay-3d-panel.tsx`:
  - **Axes**: X (red), Y (green), Z (blue) arrows from the origin
  - **Box**: 12 edges of a unit cube projected onto the image plane
  - **Grid floors**: XY, YZ, ZX grid lines projected onto the image plane
- An Angular `effect()` watches `solverResult` and `globalSettings` and redraws the overlay nodes

## Acceptance Criteria
- In full 2VP mode: 8 draggable points are visible; dragging any point updates the solver and redraws extension lines
- In Rectangle mode: only 4 points are visible; VP2 lines are hidden
- Origin point is always draggable; dragging it moves the 3D overlay and triggers a solver update
- Principal point control appears/disappears correctly based on principal point mode
- 3D overlay (box/axes/grid) renders and updates in real time as control points are dragged
- Magnifying glass appears on Shift+drag
- Canvas resizes correctly when the container is resized
- All colours match `palette.ts`

## References
- `spec:6b3208f0-528c-4713-be56-93d9b3e16bc7/fb705587-016b-4b19-a64e-e8635c7248cd` — Tech Plan: ControlPointsCanvasComponent
- `spec:6b3208f0-528c-4713-be56-93d9b3e16bc7/d2ae78d3-62e1-4693-86ad-dc7e79860484` — Core Flows 2, 3, 4, 5
- `file:src/gui/components/control-points-panel/control-points-panel.tsx`
- `file:src/gui/components/control-points-panel/overlay-3d-panel.tsx`
- `file:src/gui/components/control-points-panel/magnifying-glass.tsx`
- `file:src/gui/components/control-points-panel/vanishing-point-control.tsx`
- `file:src/gui/components/control-points-panel/origin-control.tsx`