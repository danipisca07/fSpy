# Core Flows — Angular fSpy Camera Calibration Component

## Layout Overview

The component mirrors the fSpy UI layout with three regions:

- **Left panel** — Settings (2VP-only; vanishing point axes; reference distance; principal point; rectangle mode; 3D guide; dim image)
- **Centre canvas** — The image with all interactive control points and the 3D overlay rendered on top
- **Right panel** — Results (errors/warnings plus camera parameter readouts and copy actions)

Notes:
- The **"Number of vanishing points"** control is visible but **locked to 2** (disabled).
- The **default rectangle mode state matches fSpy defaults**.

```wireframe
<!DOCTYPE html>
<html>
<head>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; font-family: monospace; font-size: 12px; }
body { background: #1a1a1a; color: #ccc; }
.shell { display: flex; height: 520px; border: 1px solid #444; }
.left { width: 220px; min-width: 220px; background: #222; border-right: 1px solid #444; padding: 10px; display: flex; flex-direction: column; gap: 10px; }
.right { width: 260px; min-width: 260px; background: #222; border-left: 1px solid #444; padding: 10px; overflow: hidden; }
.panel-title { color: #fff; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #444; padding-bottom: 4px; }
.group { display: flex; flex-direction: column; gap: 6px; }
.field { display: flex; flex-direction: column; gap: 3px; }
.field label { color: #888; font-size: 10px; }
.field select { width: 100%; background: #333; border: 1px solid #555; color: #ccc; padding: 2px 4px; }
.checkbox { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.checkbox span { color: #ccc; }
.centre { flex: 1; background: #111; position: relative; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.img-placeholder { width: 480px; height: 320px; background: #2a2a2a; border: 1px dashed #555; position: relative; }
.cp { width: 10px; height: 10px; border-radius: 50%; background: #e74c3c; border: 2px solid #fff; position: absolute; cursor: move; }
.cp.blue { background: #3498db; }
.line { position: absolute; background: #e74c3c; height: 1px; transform-origin: left center; opacity: 0.7; }
.line.blue { background: #3498db; }
.origin-cp { width: 12px; height: 12px; background: #f39c12; border: 2px solid #fff; border-radius: 2px; position: absolute; cursor: move; }
.status { position: absolute; bottom: 6px; left: 8px; font-size: 10px; color: #888; }
.badge { font-size: 9px; padding: 2px 6px; background: #2ecc71; color: #000; border-radius: 2px; }
.badge.warn { background: #f39c12; }
.badge.err { background: #e74c3c; color: #fff; }
.row { display: flex; justify-content: space-between; padding: 3px 0; border-bottom: 1px solid #333; }
.copy { padding: 1px 6px; border: 1px solid #555; background: #333; color: #ccc; font-size: 10px; }
.section { margin-top: 10px; }
</style>
</head>
<body>
<div class="shell">
  <div class="left">
    <div class="panel-title">Settings</div>

    <div class="group">
      <div class="field">
        <label>Number of vanishing points</label>
        <select disabled data-element-id="vp-count"><option selected>2</option></select>
      </div>

      <div class="panel-title" style="margin-top:6px">Vanishing point axes</div>
      <div class="field"><label>1</label><select data-element-id="vp1-axis"><option>x</option><option>-x</option><option>y</option><option>-y</option><option>z</option><option>-z</option></select></div>
      <div class="field"><label>2</label><select data-element-id="vp2-axis"><option>y</option><option>-y</option><option>x</option><option>-x</option><option>z</option><option>-z</option></select></div>

      <div class="panel-title" style="margin-top:6px">Reference distance</div>
      <div class="field"><label>Axis</label><select data-element-id="ref-axis"><option>None</option><option>x</option><option>y</option><option>z</option></select></div>

      <div class="panel-title" style="margin-top:6px">Principal point</div>
      <div class="field"><select data-element-id="pp-mode"><option>Image midpoint</option><option>Manual</option><option>From 3rd vanishing point</option></select></div>

      <div class="checkbox"><span>Rectangle mode</span><input type="checkbox" data-element-id="rectangle-mode" /></div>

      <div class="panel-title" style="margin-top:6px">3D guide</div>
      <div class="field"><select data-element-id="overlay"><option>Off</option><option>Box</option><option>yz grid floor</option><option>xz grid floor</option><option>xy grid floor</option></select></div>

      <div class="checkbox"><span>Dim image</span><input type="checkbox" data-element-id="dim-image" /></div>
    </div>
  </div>

  <div class="centre">
    <div class="img-placeholder">
      <!-- Example: full 2VP default (8 points) -->
      <div class="line" style="top:70px;left:70px;width:170px;transform:rotate(20deg)"></div>
      <div class="line" style="top:210px;left:70px;width:170px;transform:rotate(-10deg)"></div>
      <div class="line blue" style="top:70px;left:240px;width:170px;transform:rotate(160deg)"></div>
      <div class="line blue" style="top:210px;left:240px;width:170px;transform:rotate(190deg)"></div>

      <!-- VP1 endpoints -->
      <div class="cp" style="top:64px;left:64px"></div>
      <div class="cp" style="top:104px;left:224px"></div>
      <div class="cp" style="top:204px;left:64px"></div>
      <div class="cp" style="top:184px;left:224px"></div>

      <!-- VP2 endpoints -->
      <div class="cp blue" style="top:64px;left:394px"></div>
      <div class="cp blue" style="top:104px;left:224px"></div>
      <div class="cp blue" style="top:204px;left:394px"></div>
      <div class="cp blue" style="top:184px;left:224px"></div>

      <div class="origin-cp" style="top:140px;left:236px" data-element-id="origin"></div>
    </div>
    <div class="status">● Solver OK — calibrationChange emitted</div>
  </div>

  <div class="right">
    <div class="panel-title">Results</div>
    <div class="section">
      <div class="badge">OK</div>
      <div style="margin-top:6px;color:#888;font-size:10px">Errors / warnings appear here</div>
    </div>
    <div class="section">
      <div class="panel-title">Field of view</div>
      <div class="row"><span>Horizontal</span><span>1.047 <button class="copy" data-element-id="copy-hfov">Copy</button></span></div>
      <div class="row"><span>Vertical</span><span>0.698 <button class="copy" data-element-id="copy-vfov">Copy</button></span></div>
    </div>
    <div class="section">
      <div class="panel-title">Camera position</div>
      <div class="row"><span>x</span><span>… <button class="copy">Copy</button></span></div>
      <div class="row"><span>y</span><span>… <button class="copy">Copy</button></span></div>
      <div class="row"><span>z</span><span>… <button class="copy">Copy</button></span></div>
    </div>
  </div>
</div>
</body>
</html>
```

---

## Flow 1 — Image Initialisation

**Trigger:** Parent app sets the `imageUrl` input (URL or base64 data URL).

1. Component receives the new image URL and renders the image centred in the canvas area, scaled to fit while preserving aspect ratio.
2. Default control points + settings initialise (matching fSpy defaults, including rectangle mode default state).
3. The solver runs immediately with the default state.
4. If the solver produces a valid result, the 3D overlay (if enabled) updates and `calibrationChange` emits `CameraParameters`.
5. If `imageUrl` is `null` or empty, the canvas shows an empty placeholder, the results panel shows "No image loaded", and `calibrationChange` emits `null`.

---

## Flow 2 — Full 2VP Interaction (Rectangle mode OFF; default per fSpy)

**Trigger:** Rectangle mode is unchecked.

1. User sees **8 draggable endpoints**: two line segments for vanishing point 1 and two line segments for vanishing point 2.
2. User drags any endpoint to align each segment to real-world parallel lines in the photo.
3. The vanishing points are recomputed continuously while dragging; the solver re-runs on every drag update.
4. The centre overlay (axes/box/grid) updates if enabled.
5. The results panel updates (including warnings such as near-parallel lines) and `calibrationChange` emits on each solver update.

---

## Flow 3 — Rectangle Mode Interaction (Quad / 4-point)

**Trigger:** User checks **Rectangle mode** in the left settings panel.

1. The interaction simplifies to **4 draggable points** (the endpoints of VP1’s two segments), representing the corners of a rectangle/quadrilateral feature in the image.
2. Vanishing point 2 is derived automatically from these 4 points; its control points are hidden.
3. User drags any of the 4 points to better fit the rectangle in the photo.
4. Solver re-runs continuously; results panel and overlays update; `calibrationChange` emits updated `CameraParameters`.

---

## Flow 4 — Principal Point Configuration

**Trigger:** User changes the "Principal point" mode.

1. **Image midpoint:** principal point is fixed at the image centre.
2. **Manual:** principal point marker appears on the image; user drags it; solver re-runs and emits updated output.
3. **From 3rd vanishing point:** a third VP control appears; its intersection is used to compute the principal point; solver re-runs and emits updated output.

---

## Flow 5 — 3D Overlay & Origin Control (affects export)

**Trigger:** User drags the origin marker and/or changes the 3D guide.

1. The origin marker is draggable on the image.
2. Dragging the origin updates the camera translation (matching fSpy), so it **changes the emitted `CameraParameters` JSON**.
3. The 3D guide (box/grid/axes) moves with the origin and updates in real time.

---

## Flow 6 — Viewing Results (right panel)

**Trigger:** Solver state changes (any drag or settings change).

1. Errors (e.g., no image loaded) and warnings (e.g., near-parallel lines) are shown as a list at the top of the results panel.
2. When a valid camera is available, the panel shows camera parameters in grouped sections (e.g., field of view, camera position, orientation, principal point; optional focal length display).
3. Each numeric value offers a **Copy** action.

---

## Flow 7 — Calibration Export (Automatic)

**Trigger:** Any state change that triggers solving (control point drag, origin drag, settings changes, new image).

1. The component emits `calibrationChange` on each update.
2. When valid: emits a `CameraParameters` object.
3. When invalid: emits `null`.
4. The component does not include an export/save button; export/download is handled by the parent app or the demo wrapper.

```mermaid
sequenceDiagram
    participant User
    participant Component
    participant Solver
    participant ParentApp

    User->>Component: Drag control point / origin
    Component->>Solver: Solve (2VP)
    Solver-->>Component: CameraParameters | null
    Component->>Component: Update overlays + results panel
    Component->>ParentApp: calibrationChange.emit(CameraParameters | null)
```

---

## Flow 8 — Demo App: Load, Calibrate & Download

**Trigger:** Developer opens the demo app in a browser.

```wireframe
<!DOCTYPE html>
<html>
<head>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; font-family: monospace; font-size: 12px; }
body { background: #111; color: #ccc; display: flex; flex-direction: column; height: 100vh; }
.toolbar { background: #1e1e1e; border-bottom: 1px solid #333; padding: 8px 16px; display: flex; align-items: center; gap: 12px; }
.toolbar h1 { font-size: 13px; color: #fff; font-weight: bold; margin-right: 16px; }
.btn { padding: 5px 12px; background: #333; border: 1px solid #555; color: #ccc; cursor: pointer; font-size: 11px; }
.btn.primary { background: #2563eb; border-color: #3b82f6; color: #fff; }
.main { display: flex; flex: 1; overflow: hidden; }
.component-area { flex: 1; overflow: hidden; }
.json-panel { width: 280px; background: #1a1a1a; border-left: 1px solid #333; display: flex; flex-direction: column; }
.json-panel-header { padding: 8px 12px; border-bottom: 1px solid #333; display: flex; justify-content: space-between; align-items: center; }
.json-panel-header span { color: #fff; font-size: 11px; }
.json-body { flex: 1; overflow-y: auto; padding: 10px; }
.json-body pre { font-size: 10px; color: #7ec8e3; white-space: pre-wrap; word-break: break-all; }
.badge { font-size: 9px; padding: 2px 6px; background: #2ecc71; color: #000; border-radius: 2px; }
.badge.null { background: #e74c3c; color: #fff; }
</style>
</head>
<body>
  <div class="toolbar">
    <h1>fSpy Calibrator — Demo</h1>
    <input type="file" accept="image/*" data-element-id="file-input" style="display:none" />
    <button class="btn primary" data-element-id="load-btn">Load Image…</button>
    <button class="btn" data-element-id="download-btn">Download JSON</button>
    <span style="margin-left:auto;font-size:10px;color:#888">Output: </span>
    <span class="badge" data-element-id="status-badge">Valid</span>
  </div>
  <div class="main">
    <div class="component-area" style="background:#111;display:flex;align-items:center;justify-content:center;">
      <div style="color:#555;font-size:11px">&lt;fspy-calibrator ... &gt;</div>
    </div>
    <div class="json-panel">
      <div class="json-panel-header">
        <span>calibrationChange output</span>
      </div>
      <div class="json-body">
        <pre data-element-id="json-output">{ "horizontalFieldOfView": 1.047, "viewTransform": { "matrix": [[...]] } }</pre>
      </div>
    </div>
  </div>
</body>
</html>
```

1. User clicks **Load Image…** → native file picker opens → user selects a local image file.
2. Demo app reads the file as a data URL and sets it on the `imageUrl` input of the calibration component.
3. The calibration component renders the image with fSpy defaults; the solver runs and `calibrationChange` fires.
4. The JSON panel displays the live output, updating on every `calibrationChange` event.
5. The status badge shows **Valid** (green) or **Null** (red) depending on the current solver result.
6. User adjusts control points and settings inside the component until satisfied.
7. User clicks **Download JSON** → the current `CameraParameters` JSON is saved as `calibration.json`.
