I have created the following plan after thorough exploration and analysis of the codebase. Follow the below plan verbatim. Trust the files and references. Do not re-verify what's written in the plan. Explore only when absolutely necessary. First implement all the proposed file changes and then I'll review all the changes together at the end.

## Observations

- `CalibrationStateService` already has `setReferenceDistanceAnchor(position)` and `setReferenceDistanceHandle(handleIndex, offset)` mutators ready to use.
- `ControlPointsStateBase` already carries `referenceDistanceAnchor` and `referenceDistanceHandleOffsets`.
- `Solver.referenceDistanceHandlesRelativePositions()` is the canonical function to compute handle positions from the anchor + offsets + VP direction.
- `MathUtil.dot`, `MathUtil.normalized`, and `MathUtil.difference` are all available for the reverse offset computation.
- `Solver` is **not yet imported** in the component — it must be added.
- `Palette.referenceDistanceControlColor` (`yellow`) is the correct colour for all three reference distance nodes.
- The image opacity effect gap is a one-liner: a new `effect()` watching `globalSettings` and calling `konvaImage.opacity()`.

## Approach

Both fixes are purely additive to `file:angular/projects/fspy-calibrator/src/lib/control-points-canvas/control-points-canvas.component.ts`. Fix 1 follows the exact same pattern as `originRect` (field declaration → node creation → drag wiring → position update). Fix 2 mirrors the existing image-load effect but watches `globalSettings` instead of `imageState`.

---

## Implementation Steps

### 1 — Add `Solver` import

In the import block of `control-points-canvas.component.ts`, add:

```
import Solver from '../solver/solver'
```

`Solver` is needed for `Solver.referenceDistanceHandlesRelativePositions()` and `Solver.vanishingPointIndexForAxis()` in the drag handler.

---

### 2 — Declare four new private fields

After the `private principalPointCircle!: Konva.Circle` field declaration, add four new private fields:

- `private referenceDistanceAnchorRect!: Konva.Rect`
- `private referenceDistanceHandle0!: Konva.Circle`
- `private referenceDistanceHandle1!: Konva.Circle`
- `private referenceDistanceLine!: Konva.Line`

---

### 3 — Create Konva nodes in `createAllNodes()`

At the end of `createAllNodes()`, after `this.controlLayer.add(this.principalPointCircle)`, create and add the four new nodes:

| Node | Type | Style |
|---|---|---|
| `referenceDistanceAnchorRect` | `Konva.Rect` | Same as `originRect`: `width: 10, height: 10, fill: Palette.referenceDistanceControlColor, offsetX: 5, offsetY: 5, draggable: true` |
| `referenceDistanceHandle0` | `Konva.Circle` | `radius: 5, fill: Palette.referenceDistanceControlColor, stroke: Palette.referenceDistanceControlColor, draggable: true` |
| `referenceDistanceHandle1` | `Konva.Circle` | Same as `referenceDistanceHandle0` |
| `referenceDistanceLine` | `Konva.Line` | `strokeWidth: 1, stroke: Palette.referenceDistanceControlColor` |

Add all four to `this.controlLayer`.

---

### 4 — Wire drag events in `wireDragEvents()`

At the end of `wireDragEvents()`, after the `principalPointCircle` block, add three drag handlers:

**Anchor drag** — straightforward, mirrors `originRect`:
- On `dragmove`: set `isDragging = true`, convert position to relative via `abs2RelPoint`, call `this.service.setReferenceDistanceAnchor(relPos)`, update `magnifyingGlassPosition`.
- On `dragend`: set `isDragging = false`.

**Handle 0 drag** — requires offset computation:
- On `dragmove`: set `isDragging = true`, then:
  1. Read `baseState = this.service.controlPointsStateBase()`, `settingsBase = this.service.calibrationSettingsBase()`, `solverResult = this.service.solverResult()`, `imageState = this.service.imageState()`.
  2. Guard: if `settingsBase.referenceDistanceAxis` is null or `solverResult.cameraParameters` is null, return early.
  3. Compute `vpIndex = Solver.vanishingPointIndexForAxis(settingsBase.referenceDistanceAxis, solverResult.cameraParameters.vanishingPointAxes)`.
  4. Convert the vanishing point from image-plane to relative coords: `vpRel = CoordinatesUtil.convert(solverResult.cameraParameters.vanishingPoints[vpIndex], ImageCoordinateFrame.ImagePlane, ImageCoordinateFrame.Relative, imageState.width!, imageState.height!)`.
  5. Compute `anchorToVpDir = MathUtil.normalized(MathUtil.difference(vpRel, baseState.referenceDistanceAnchor))`.
  6. Compute `handleRelPos = this.abs2RelPoint({ x: this.referenceDistanceHandle0.x(), y: this.referenceDistanceHandle0.y() })`.
  7. Compute `offset = MathUtil.dot(MathUtil.difference(handleRelPos, baseState.referenceDistanceAnchor), anchorToVpDir)`.
  8. Call `this.service.setReferenceDistanceHandle(0, offset)`.
  9. Update `magnifyingGlassPosition`.
- On `dragend`: set `isDragging = false`.

**Handle 1 drag** — identical to Handle 0 but uses `referenceDistanceHandle1` and calls `setReferenceDistanceHandle(1, offset)`.

---

### 5 — Update positions in `updateControlPoints()`

At the end of `updateControlPoints()`, just before `this.controlLayer.batchDraw()`, add a visibility/position block:

```
const referenceAxis = settingsBase.referenceDistanceAxis
const showRefDistance = referenceAxis !== null && !!solverResult.cameraParameters
```

**When `showRefDistance` is `true`:**
- Position `referenceDistanceAnchorRect` at `rel2AbsPoint(baseState.referenceDistanceAnchor)` and set `visible(true)`.
- Call `Solver.referenceDistanceHandlesRelativePositions(baseState, referenceAxis, solverResult.cameraParameters.vanishingPoints, solverResult.cameraParameters.vanishingPointAxes, imageState.width!, imageState.height!)` to get `[h0Rel, h1Rel]`.
- Convert both to absolute: `h0Abs = rel2AbsPoint(h0Rel)`, `h1Abs = rel2AbsPoint(h1Rel)`.
- Position `referenceDistanceHandle0` at `h0Abs` and set `visible(true)`.
- Position `referenceDistanceHandle1` at `h1Abs` and set `visible(true)`.
- Set `referenceDistanceLine.points([h0Abs.x, h0Abs.y, h1Abs.x, h1Abs.y])` and set `visible(true)`.

**When `showRefDistance` is `false`:**
- Set `visible(false)` on all four nodes.

> Note: `imageState` is already read at the top of `updateControlPoints()` via `this.service.imageState()` — add that read if it isn't already there, or reuse the existing `solverResult` variable.

---

### 6 — Add image opacity effect in `registerEffects()`

At the end of `registerEffects()`, after the existing three `effect()` calls, add a fourth:

```ts
effect(() => {
  const opacity = this.service.globalSettings().imageOpacity
  if (this.konvaImage) {
    this.konvaImage.opacity(opacity)
    this.imageLayer.batchDraw()
  }
})
```

This watches `globalSettings` reactively. Whenever `imageOpacity` changes (e.g. the "Dim image" checkbox toggles), the Konva image node opacity updates immediately without waiting for a new image load.

---

## Data Flow Summary

```mermaid
sequenceDiagram
    participant User
    participant KonvaNode as Konva Drag (anchor / handle)
    participant Component as ControlPointsCanvasComponent
    participant Service as CalibrationStateService
    participant Solver as Solver.solve2VP()

    User->>KonvaNode: drag
    KonvaNode->>Component: dragmove event
    Component->>Component: compute relPos / offset
    Component->>Service: setReferenceDistanceAnchor(relPos)\nor setReferenceDistanceHandle(i, offset)
    Service->>Solver: solve2VP() [next tick]
    Solver-->>Service: SolverResult
    Service-->>Component: effect() fires
    Component->>KonvaNode: updateControlPoints() repositions all nodes
```