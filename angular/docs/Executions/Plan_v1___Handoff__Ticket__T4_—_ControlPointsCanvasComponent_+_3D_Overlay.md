I have created the following plan after thorough exploration and analysis of the codebase. Follow the below plan verbatim. Trust the files and references. Do not re-verify what's written in the plan. Explore only when absolutely necessary. First implement all the proposed file changes and then I'll review all the changes together at the end.

## Observations

The Angular 21 workspace (`angular/`) already has `konva: ^10.2.0` in `package.json`. T2 (verbatim source copy) places all fSpy solver/types/defaults/style files under `angular/projects/fspy-calibrator/src/lib/` in mirrored sub-directories. T3 creates `CalibrationStateService` at `angular/projects/fspy-calibrator/src/lib/calibration-state.service.ts` with 8 `WritableSignal` fields and typed mutators. The React `control-points-panel.tsx` and `overlay-3d-panel.tsx` are the direct reference implementations to translate into Angular + Konva.

## Approach

Create a single standalone `ControlPointsCanvasComponent` that owns a Konva `Stage` with two layers. All Konva nodes are created once in `ngAfterViewInit` and stored as private fields; three `effect()` calls (registered via `runInInjectionContext`) imperatively update node positions, visibility, and colours whenever signals change. The 3D overlay nodes are destroyed and recreated on each overlay-relevant signal change, matching the stateless render pattern of `overlay-3d-panel.tsx`.

---

## Implementation Steps

### 1 — Create the component directory and files

Create three new files:
- `file:angular/projects/fspy-calibrator/src/lib/control-points-canvas/control-points-canvas.component.ts`
- `file:angular/projects/fspy-calibrator/src/lib/control-points-canvas/control-points-canvas.component.html`
- `file:angular/projects/fspy-calibrator/src/lib/control-points-canvas/control-points-canvas.component.css`

---

### 2 — Component class skeleton

In `control-points-canvas.component.ts`:

- Declare as a standalone Angular component with selector `fspy-control-points-canvas`.
- Inject `CalibrationStateService`, `ElementRef`, and `Injector` from `@angular/core`.
- Declare private fields for the Konva objects:

| Field | Type | Purpose |
|---|---|---|
| `stage` | `Konva.Stage` | Root Konva stage |
| `imageLayer` | `Konva.Layer` | Background image only |
| `controlLayer` | `Konva.Layer` | All interactive + overlay nodes |
| `konvaImage` | `Konva.Image \| null` | The background image node |
| `vp1Circles` | `Konva.Circle[]` (length 4) | VP1 draggable endpoints |
| `vp2Circles` | `Konva.Circle[]` (length 4) | VP2 draggable endpoints |
| `thirdVpCircles` | `Konva.Circle[]` (length 4) | Third VP draggable endpoints |
| `vp1Lines` | `Konva.Line[]` (length 2) | VP1 solid segment lines |
| `vp2Lines` | `Konva.Line[]` (length 2) | VP2 solid segment lines |
| `thirdVpLines` | `Konva.Line[]` (length 2) | Third VP solid segment lines |
| `vp1ExtLines` | `Konva.Line[]` (length 2) | VP1 dashed extension lines to VP |
| `vp2ExtLines` | `Konva.Line[]` (length 2) | VP2 dashed extension lines to VP |
| `originRect` | `Konva.Rect` | Origin draggable square |
| `principalPointCircle` | `Konva.Circle` | Principal point draggable circle |
| `overlayNodes` | `Konva.Line[]` | 3D overlay lines (recreated each update) |

- Declare private state fields: `containerWidth: number`, `containerHeight: number`, `shiftIsDown: boolean`, `isDragging: boolean`, `magnifyingGlassPosition: Point2D`, `resizeObserver: ResizeObserver`.

---

### 3 — `ngAfterViewInit` — Stage and layer initialisation

In `ngAfterViewInit()`:

1. Read the host element's `clientWidth` / `clientHeight` into `containerWidth` / `containerHeight`.
2. Create `this.stage = new Konva.Stage({ container: this.el.nativeElement, width, height })`.
3. Create `this.imageLayer = new Konva.Layer()` and `this.controlLayer = new Konva.Layer()`.
4. Add both layers to the stage (`stage.add(imageLayer, controlLayer)`).
5. Set up a `ResizeObserver` on `this.el.nativeElement`; on each resize entry update `containerWidth`/`containerHeight`, call `this.stage.size({width, height})`, and call `this.updateControlPoints()` (a private method that repositions all nodes — see Step 6).
6. Call `this.createAllNodes()` (Step 4).
7. Call `this.wireDragEvents()` (Step 5).
8. Register document-level `keydown`/`keyup` listeners to track `shiftIsDown`.
9. Register document-level `mouseup` listener to clear `isDragging`.
10. Call `runInInjectionContext(this.injector, () => this.registerEffects())` (Step 7).

---

### 4 — `createAllNodes()` — One-time Konva node creation

Create all nodes and add them to `controlLayer`. Do **not** set positions here — positions are set by the effects.

- **VP1 circles**: 4 `Konva.Circle` nodes with `draggable: true`, `radius: 5`, colour from `Palette.colorForAxis(calibrationSettingsBase().firstVanishingPointAxis)`.
- **VP2 circles**: 4 `Konva.Circle` nodes, colour from `Palette.colorForAxis(calibrationSettingsBase().secondVanishingPointAxis)`.
- **Third VP circles**: 4 `Konva.Circle` nodes, colour from `Palette.colorForAxis(Axis.PositiveZ)` (the remaining axis colour, matching `vanishingPointColor(2)` logic in `control-points-panel.tsx`).
- **VP1/VP2/ThirdVP lines**: 2 `Konva.Line` nodes each, `strokeWidth: 1`, matching VP colour.
- **VP1/VP2 extension lines**: 2 `Konva.Line` nodes each, `dash: [4, 4]`, `opacity: 0.5`, matching VP colour.
- **Origin rect**: `Konva.Rect` with `width: 10`, `height: 10`, `fill: Palette.white`, `draggable: true`, offset by `{x: 5, y: 5}` to centre it.
- **Principal point circle**: `Konva.Circle` with `radius: 5`, `fill: Palette.principalPointColor`, `draggable: true`.

---

### 5 — `wireDragEvents()` — Attach Konva drag callbacks

For each draggable node, attach a `dragmove` listener. Inside each listener:

1. Set `this.isDragging = true`.
2. Compute `relPos = this.abs2RelPoint({ x: node.x(), y: node.y() })`.
3. Call the appropriate `CalibrationStateService` mutator:
   - `vp1Circles[segIdx * 2 + ptIdx]` → `service.setFirstVanishingPointControlPoint(segIdx, ptIdx, relPos)`
   - `vp2Circles[segIdx * 2 + ptIdx]` → `service.setSecondVanishingPointControlPoint(segIdx, ptIdx, relPos)`
   - `thirdVpCircles[segIdx * 2 + ptIdx]` → `service.setThirdVanishingPointControlPoint(segIdx, ptIdx, relPos)`
   - `originRect` → `service.setOrigin(relPos)`
   - `principalPointCircle` → `service.setPrincipalPoint(relPos)`
4. Update `this.magnifyingGlassPosition` to the clamped absolute position (using `clampedAbsPoint()`).

Attach `dragend` on all nodes to clear `isDragging`.

---

### 6 — Coordinate utility private methods

Translate the private methods from `control-points-panel.tsx` verbatim into TypeScript methods on the component class:

- **`imageAbsoluteAABB(): AABB | null`** — mirrors `imageAbsoluteAABB()` in `control-points-panel.tsx` using `containerWidth`, `containerHeight`, `imageState.width`, `imageState.height`, and `applyImagePadding = false` (no padding in the Angular version).
- **`rel2AbsPoint(point: Point2D): Point2D`** — maps relative [0,1] coords to absolute pixel coords within the image AABB.
- **`abs2RelPoint(point: Point2D, clamp = true): Point2D`** — inverse of above.
- **`clampedAbsPoint(point: Point2D): Point2D`** — clamps to image AABB bounds.
- **`imagePlane2Abs(point: Point2D): Point2D`** — uses `CoordinatesUtil.convert(point, ImagePlane, Relative, w, h)` then `rel2AbsPoint`.

---

### 7 — `registerEffects()` — Three Angular effects

Call this inside `runInInjectionContext` from `ngAfterViewInit`.

#### Effect A — Image layer (watches `imageState`)

```
effect(() => {
  const imgState = this.service.imageState()
  if (!imgState.url) { this.imageLayer.destroyChildren(); return }
  const img = new Image()
  img.onload = () => {
    this.konvaImage?.destroy()
    const aabb = this.imageAbsoluteAABB()
    if (!aabb) return
    this.konvaImage = new Konva.Image({ image: img, x: aabb.xMin, y: aabb.yMin,
      width: AABBOps.width(aabb), height: AABBOps.height(aabb),
      opacity: this.service.globalSettings().imageOpacity })
    this.imageLayer.add(this.konvaImage)
    this.imageLayer.batchDraw()
  }
  img.src = imgState.url
})
```

#### Effect B — Control point positions and visibility

Watches: `controlPointsStateBase`, `controlPointsState2VP`, `calibrationSettings2VP`, `calibrationSettingsBase`, `solverResult`.

Call a private `updateControlPoints()` method that:

1. Reads `imageAbsoluteAABB()` — if null, return early.
2. **VP1 circles and lines**: map `controlPointsStateBase().firstVanishingPoint.lineSegments[s][p]` through `rel2AbsPoint()` → set `vp1Circles[s*2+p].position()`.  Update `vp1Lines[s]` points from the two endpoints of segment `s`.
3. **VP1 extension lines**: compute midpoint of each segment, get `vanishingPointAbs(0)` from `solverResult`; set `vp1ExtLines[s]` points as `[midpoint, vanishingPoint]`. Hide if VP is null.
4. **VP2 visibility**: if `calibrationSettings2VP().quadModeEnabled`, hide all `vp2Circles` and `vp2Lines`; derive VP2 control state from VP1 corners (same logic as `render2VPControlPoints()` in `control-points-panel.tsx`). Otherwise show VP2 nodes and update positions from `controlPointsState2VP().secondVanishingPoint`.
5. **VP2 extension lines**: same pattern as VP1, using `vanishingPointAbs(1)`.
6. **Third VP**: visible only when `calibrationSettings2VP().principalPointMode === PrincipalPointMode2VP.FromThirdVanishingPoint`. Update positions from `controlPointsState2VP().thirdVanishingPoint`.
7. **Origin rect**: `rel2AbsPoint(controlPointsStateBase().origin)` → `originRect.position()`.
8. **Principal point circle**: visible only when `principalPointMode === PrincipalPointMode2VP.Manual`. Position from `rel2AbsPoint(controlPointsStateBase().principalPoint)`.
9. **VP colours**: update `fill` and `stroke` on all VP circles and lines using `Palette.colorForAxis(calibrationSettingsBase().firstVanishingPointAxis)` / `secondVanishingPointAxis`.
10. Call `controlLayer.batchDraw()`.

#### Effect C — 3D overlay

Watches: `solverResult`, `globalSettings`, `calibrationSettingsBase`.

1. Destroy all existing `overlayNodes` and clear the array.
2. Read `cameraParameters` from `solverResult()`. If null, call `controlLayer.batchDraw()` and return.
3. Read `overlay3DGuide` from `globalSettings()`.
4. Call `this.renderAxes(cameraParameters)` → returns `Konva.Line[]`, add to `overlayNodes`.
5. Switch on `overlay3DGuide`:
   - `Box` → `this.renderBox(cameraParameters)` → add to `overlayNodes`
   - `XYGridFloor` → `this.renderGridFloor(Axis.PositiveZ, cameraParameters)` → add to `overlayNodes`
   - `YZGridFloor` → `this.renderGridFloor(Axis.PositiveX, cameraParameters)` → add to `overlayNodes`
   - `ZXGridFloor` → `this.renderGridFloor(Axis.PositiveY, cameraParameters)` → add to `overlayNodes`
6. Add all `overlayNodes` to `controlLayer` (insert before VP nodes so they render behind).
7. Call `controlLayer.batchDraw()`.

---

### 8 — 3D overlay private methods

Translate `overlay-3d-panel.tsx` methods verbatim into private TypeScript methods:

- **`project(point: Vector3D, cameraParameters: CameraParameters): Point2D`** — mirrors `project()` in `overlay-3d-panel.tsx`. Uses `MathUtil.perspectiveProject`, `CoordinatesUtil.convert(ImagePlane → Relative)`, then maps to absolute pixel via `imageAbsoluteAABB()`.
- **`normalizationFactor(cameraParameters: CameraParameters): number`** — mirrors the getter in `overlay-3d-panel.tsx`.
- **`renderAxes(cameraParameters): Konva.Line[]`** — creates 6 `Konva.Line` nodes (shaft + arrowhead per axis) for X (red), Y (green), Z (blue). Mirrors `renderAxis()` in `overlay-3d-panel.tsx`. Respects `referenceDistanceAxis` (shaft hidden when axis matches reference axis, only arrowhead shown).
- **`renderBox(cameraParameters): Konva.Line[]`** — creates 6 `Konva.Line` nodes (2 faces + 4 edges). Mirrors `renderBox()` in `overlay-3d-panel.tsx`. Uses `Palette.lightGray`, `strokeWidth: 0.7`, `opacity: 0.5`.
- **`renderGridFloor(normalAxis: Axis, cameraParameters): Konva.Line[]`** — creates 22 `Konva.Line` nodes (11 × 2 directions). Mirrors `renderGridFloor()` in `overlay-3d-panel.tsx`.

---

### 9 — Magnifying glass in the template

In `control-points-canvas.component.html`:

- A `<div #stageContainer style="width:100%;height:100%">` that Konva mounts into.
- A magnifying glass `<div>` that is shown only when `isDragging && shiftIsDown && imageState.url`. Implement the same CSS background-image zoom technique as `magnifying-glass.tsx`:
  - Outer div: `position: absolute`, `width: 180px`, `height: 180px`, `border-radius: 50%`, `overflow: hidden`, `pointer-events: none`, translated to `magnifyingGlassPosition`.
  - Inner div: `background-image: url(imageUrl)`, `background-size: cover`, sized and translated to show the zoomed crop centred on the drag point.
  - Two crosshair divs (1px white lines, centred in the circle).

Bind the outer div's `transform` to `magnifyingGlassPosition` and the inner div's `transform` to the computed `xBg`/`yBg` values (same formula as `magnifying-glass.tsx`).

---

### 10 — Component styles

In `control-points-canvas.component.css`:

- `:host { display: block; position: relative; width: 100%; height: 100%; overflow: hidden; }`
- The stage container div fills the host.
- The magnifying glass div is `position: absolute; pointer-events: none`.

---

### 11 — `ngOnDestroy` cleanup

- `this.resizeObserver.disconnect()`
- `this.stage.destroy()`
- Remove document-level `keydown`/`keyup`/`mouseup` listeners (store references to the bound handlers in `ngAfterViewInit`).

---

### 12 — Export from `public-api.ts`

In `file:angular/projects/fspy-calibrator/src/public-api.ts`, add:

```
export * from './lib/control-points-canvas/control-points-canvas.component';
```

---

## Data flow summary

```mermaid
sequenceDiagram
    participant User as User (drag)
    participant Konva as Konva dragmove
    participant Comp as ControlPointsCanvasComponent
    participant Service as CalibrationStateService
    participant EffectB as Effect B (positions)
    participant EffectC as Effect C (3D overlay)

    User->>Konva: drag circle/rect
    Konva->>Comp: dragmove event
    Comp->>Comp: abs2RelPoint(pixelPos)
    Comp->>Service: setFirstVanishingPointControlPoint(...)
    Service->>EffectB: signal change detected
    EffectB->>Comp: updateControlPoints()
    Comp->>Konva: update node positions + visibility
    Service->>EffectC: solverResult signal updated (next tick)
    EffectC->>Comp: destroy old overlay nodes, create new Konva.Line nodes
    Comp->>Konva: controlLayer.batchDraw()
```