# Core Flows — fSpy Calibrator: Three.js Camera Output

## Overview

This spec covers all user-facing and developer-facing flows for the `fspy-calibrator` Angular component, including the new Three.js camera output feature. Flows 1–7 are the existing calibration flows (unchanged). Flows 8–10 are new or updated for the Three.js output.

---

## Component Layout

The component has three fixed regions:

- **Left panel** — Settings (2VP-only; vanishing point axes; reference distance; principal point; rectangle mode; 3D guide; dim image)
- **Centre canvas** — Image with all interactive control points and the 3D overlay
- **Right panel** — Results (errors/warnings, camera parameter readouts, copy actions)

The **"Number of vanishing points"** control is visible but locked to 2 (disabled).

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
        <select disabled><option selected>2</option></select>
      </div>
      <div class="panel-title" style="margin-top:6px">Vanishing point axes</div>
      <div class="field"><label>1</label><select><option>x</option><option>-x</option><option>y</option><option>-y</option><option>z</option><option>-z</option></select></div>
      <div class="field"><label>2</label><select><option>y</option><option>-y</option><option>x</option><option>-x</option><option>z</option><option>-z</option></select></div>
      <div class="panel-title" style="margin-top:6px">Reference distance</div>
      <div class="field"><label>Axis</label><select><option>None</option><option>x</option><option>y</option><option>z</option></select></div>
      <div class="panel-title" style="margin-top:6px">Principal point</div>
      <div class="field"><select><option>Image midpoint</option><option>Manual</option><option>From 3rd vanishing point</option></select></div>
      <div class="checkbox"><span>Rectangle mode</span><input type="checkbox" /></div>
      <div class="panel-title" style="margin-top:6px">3D guide</div>
      <div class="field"><select><option>Off</option><option>Box</option><option>yz grid floor</option><option>xz grid floor</option><option>xy grid floor</option></select></div>
      <div class="checkbox"><span>Dim image</span><input type="checkbox" /></div>
    </div>
  </div>
  <div class="centre">
    <div class="img-placeholder">
      <div class="line" style="top:70px;left:70px;width:170px;transform:rotate(20deg)"></div>
      <div class="line" style="top:210px;left:70px;width:170px;transform:rotate(-10deg)"></div>
      <div class="line blue" style="top:70px;left:240px;width:170px;transform:rotate(160deg)"></div>
      <div class="line blue" style="top:210px;left:240px;width:170px;transform:rotate(190deg)"></div>
      <div class="cp" style="top:64px;left:64px"></div>
      <div class="cp" style="top:104px;left:224px"></div>
      <div class="cp" style="top:204px;left:64px"></div>
      <div class="cp" style="top:184px;left:224px"></div>
      <div class="cp blue" style="top:64px;left:394px"></div>
      <div class="cp blue" style="top:104px;left:224px"></div>
      <div class="cp blue" style="top:204px;left:394px"></div>
      <div class="cp blue" style="top:184px;left:224px"></div>
      <div class="origin-cp" style="top:140px;left:236px"></div>
    </div>
    <div class="status">● Solver OK — calibrationChange + threeCameraChange emitted</div>
  </div>
  <div class="right">
    <div class="panel-title">Results</div>
    <div class="section"><div class="badge">OK</div></div>
    <div class="section">
      <div class="panel-title">Field of view</div>
      <div class="row"><span>Horizontal</span><span>1.047 <button class="copy">Copy</button></span></div>
      <div class="row"><span>Vertical</span><span>0.698 <button class="copy">Copy</button></span></div>
    </div>
    <div class="section">
      <div class="panel-title">Camera position</div>
      <div class="row"><span>x</span><span>2.3 <button class="copy">Copy</button></span></div>
      <div class="row"><span>y</span><span>4.1 <button class="copy">Copy</button></span></div>
      <div class="row"><span>z</span><span>8.7 <button class="copy">Copy</button></span></div>
    </div>
  </div>
</div>
</body>
</html>
```

---

## Flow 1 — Image Initialisation

**Trigger:** Parent app sets the `imageUrl` input (URL or base64 data URL).

1. Component receives the new image URL and renders the image centred in the canvas, scaled to fit while preserving aspect ratio.
2. Default control points and settings initialise (matching fSpy defaults).
3. The solver runs immediately with the default state.
4. If the solver produces a valid result, the 3D overlay (if enabled) updates; `calibrationChange` emits `CameraParameters` and `threeCameraChange` emits `ThreeCameraConfig`.
5. If `imageUrl` is `null` or empty, the canvas shows an empty placeholder, the results panel shows "No image loaded", and both outputs emit `null`.

---

## Flow 2 — Full 2VP Interaction (Rectangle mode OFF)

**Trigger:** Rectangle mode is unchecked (default).

1. User sees **8 draggable endpoints**: two line segments for VP1 and two for VP2.
2. User drags any endpoint to align each segment to real-world parallel lines in the photo.
3. Vanishing points are recomputed continuously while dragging; the solver re-runs on every drag update.
4. The centre overlay updates if enabled.
5. The results panel updates (including near-parallel-line warnings); both `calibrationChange` and `threeCameraChange` emit on each solver update.

---

## Flow 3 — Rectangle Mode Interaction (Quad / 4-point)

**Trigger:** User checks **Rectangle mode** in the left settings panel.

1. Interaction simplifies to **4 draggable points** (corners of a rectangle/quad feature in the image).
2. VP2 is derived automatically; its control points are hidden.
3. User drags any of the 4 points to fit the rectangle in the photo.
4. Solver re-runs continuously; results panel and overlays update; both outputs emit updated values.

---

## Flow 4 — Principal Point Configuration

**Trigger:** User changes the "Principal point" mode.

1. **Image midpoint:** principal point is fixed at the image centre.
2. **Manual:** a principal point marker appears on the image; user drags it; solver re-runs and both outputs emit updated values.
3. **From 3rd vanishing point:** a third VP control appears; its intersection computes the principal point; solver re-runs and both outputs emit updated values.

---

## Flow 5 — 3D Overlay & Origin Control

**Trigger:** User drags the origin marker and/or changes the 3D guide.

1. The origin marker is draggable on the image.
2. Dragging the origin updates the camera translation — this **changes both emitted outputs**.
3. The 3D guide (box/grid/axes) moves with the origin and updates in real time.

---

## Flow 6 — Viewing Results (right panel)

**Trigger:** Solver state changes (any drag or settings change).

1. Errors and warnings are shown at the top of the results panel.
2. When a valid camera is available, the panel shows grouped camera parameters (field of view, camera position, orientation, principal point).
3. Each numeric value offers a **Copy** action.

---

## Flow 7 — Calibration Export (Automatic)

**Trigger:** Any state change that triggers solving.

1. On each solver update, the component emits two outputs in parallel:
   - `calibrationChange` → raw `CameraParameters` object (or `null`)
   - `threeCameraChange` → `ThreeCameraConfig` object ready for Three.js (or `null`)
2. Both emit `null` when no image is loaded or the calibration is invalid.
3. The component has no export/save button; download is handled by the parent app or demo wrapper.

```mermaid
sequenceDiagram
    participant User
    participant Component
    participant Solver
    participant ParentApp

    User->>Component: Drag control point / origin / change setting
    Component->>Solver: Solve (2VP, with cameraDistanceScale)
    Solver-->>Component: CameraParameters | null
    Component->>Component: Derive ThreeCameraConfig (coord conversion + matrix layout)
    Component->>ParentApp: calibrationChange.emit(CameraParameters | null)
    Component->>ParentApp: threeCameraChange.emit(ThreeCameraConfig | null)
    ParentApp->>ParentApp: applyThreeCameraConfig(camera, config)
```

---

## Flow 8 — Demo App: Load, Calibrate & Preview in Three.js

**Trigger:** Developer opens the demo app in a browser.

```wireframe
<!DOCTYPE html>
<html>
<head>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; font-family: monospace; font-size: 12px; }
body { background: #111; color: #ccc; display: flex; flex-direction: column; height: 100vh; }
.toolbar { background: #1e1e1e; border-bottom: 1px solid #333; padding: 8px 16px; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.toolbar h1 { font-size: 13px; color: #fff; font-weight: bold; margin-right: 6px; }
.btn { padding: 5px 10px; background: #333; border: 1px solid #555; color: #ccc; cursor: pointer; font-size: 11px; }
.btn.primary { background: #2563eb; border-color: #3b82f6; color: #fff; }
.btn:disabled { opacity: 0.4; cursor: default; }
.slider-group { display: flex; align-items: center; gap: 6px; margin-left: 8px; }
.slider-group label { color: #888; font-size: 10px; white-space: nowrap; }
.slider-group input[type=range] { width: 110px; accent-color: #3b82f6; }
.slider-group .val { color: #ccc; font-size: 10px; min-width: 28px; }
.badge { font-size: 9px; padding: 2px 6px; border-radius: 2px; }
.badge.valid { background: #2ecc71; color: #000; }
.badge.null { background: #e74c3c; color: #fff; }
.main { display: flex; flex: 1; overflow: hidden; }
.calibrator-area { flex: 1; overflow: hidden; background: #111; display: flex; align-items: center; justify-content: center; border-right: 1px solid #333; }
.calibrator-label { color: #444; font-size: 11px; }
.preview-panel { width: 420px; min-width: 420px; background: #1a1a1a; display: flex; flex-direction: column; }
.preview-header { padding: 8px 12px; border-bottom: 1px solid #333; display: flex; justify-content: space-between; align-items: center; }
.preview-header .title { color: #fff; font-size: 11px; }
.preview-header .sub { color: #555; font-size: 10px; }
.preview-canvas { flex: 1; background: #0d0d0d; position: relative; overflow: hidden; }
.bg-img { position: absolute; inset: 0; background: linear-gradient(135deg,#1a1a2e 0%,#16213e 50%,#0f3460 100%); opacity: 0.7; }
.scene-label { position: absolute; top: 8px; left: 8px; font-size: 9px; color: #555; }
.axis-x { position: absolute; width: 90px; height: 2px; background: #e74c3c; top: 50%; left: 50%; transform-origin: left center; transform: rotate(-18deg); }
.axis-y { position: absolute; width: 2px; height: 90px; background: #2ecc71; bottom: 50%; left: 50%; }
.axis-z { position: absolute; width: 70px; height: 2px; background: #3498db; top: 50%; left: 50%; transform-origin: left center; transform: rotate(28deg); }
.lbl { position: absolute; font-size: 9px; font-weight: bold; }
.origin-dot { position: absolute; width: 6px; height: 6px; border-radius: 50%; background: #fff; top: calc(50% - 3px); left: calc(50% - 3px); }
.preview-footer { padding: 6px 12px; border-top: 1px solid #333; font-size: 10px; color: #666; }
</style>
</head>
<body>
  <div class="toolbar">
    <h1>fSpy Calibrator — Demo</h1>
    <input type="file" accept="image/*" style="display:none" data-element-id="file-input" />
    <button class="btn primary" data-element-id="load-btn">Load Image…</button>
    <button class="btn" data-element-id="dl-params-btn">↓ CameraParameters</button>
    <button class="btn" data-element-id="dl-three-btn">↓ ThreeCameraConfig</button>
    <div class="slider-group">
      <label>Camera Distance Scale</label>
      <input type="range" min="0.1" max="1000" step="0.1" value="10" data-element-id="scale-slider" />
      <span class="val" data-element-id="scale-val">10.0</span>
    </div>
    <span style="margin-left:auto;font-size:10px;color:#666">Output: </span>
    <span class="badge valid" data-element-id="status-badge">Valid</span>
  </div>
  <div class="main">
    <div class="calibrator-area">
      <span class="calibrator-label">&lt;fspy-calibrator [imageUrl]="…" [cameraDistanceScale]="scale" (threeCameraChange)="…"&gt;</span>
    </div>
    <div class="preview-panel">
      <div class="preview-header">
        <span class="title">Three.js Preview</span>
        <span class="sub">Live · auto-updates on calibrationChange</span>
      </div>
      <div class="preview-canvas">
        <div class="bg-img"></div>
        <span class="scene-label">calibration image (background)</span>
        <div class="axis-x"></div>
        <div class="axis-y"></div>
        <div class="axis-z"></div>
        <div class="origin-dot"></div>
        <span class="lbl" style="top:calc(50%-6px);left:calc(50%+94px);color:#e74c3c">X</span>
        <span class="lbl" style="bottom:calc(50%+94px);left:calc(50%+4px);color:#2ecc71">Y</span>
        <span class="lbl" style="top:calc(50%-6px);left:calc(50%+72px);color:#3498db">Z</span>
      </div>
      <div class="preview-footer">fov: 60.0° &nbsp;|&nbsp; aspect: 1.78 &nbsp;|&nbsp; pos: (2.3, 4.1, 8.7)</div>
    </div>
  </div>
</body>
</html>
```

1. User clicks **Load Image…** → native file picker opens → user selects a local image file.
2. Demo reads the file as a data URL and passes it to the calibrator component.
3. The calibrator renders the image with fSpy defaults; the solver runs immediately; `threeCameraChange` fires.
4. The **Three.js preview panel** shows the calibration image as a background and renders a 3D axis gizmo (X/Y/Z) at the scene origin using the calibrated camera. The preview updates live on every `threeCameraChange` event.
5. User adjusts control points and settings inside the calibrator → preview updates in real time.
6. User moves the **Camera Distance Scale** slider → the calibrator re-runs the solver with the new scale → camera position in the preview updates.
7. User clicks **↓ CameraParameters** → downloads `calibration.json` (raw solver output).
8. User clicks **↓ ThreeCameraConfig** → downloads `three-camera-config.json` (the Three.js-ready config).
9. Both download buttons are disabled until a valid calibration exists (status badge shows **Valid**).

---

## Flow 9 — Three.js Camera Output (Automatic)

**Trigger:** Any state change that triggers solving (same as Flow 7).

1. After each solver run that produces a valid result, the component derives a `ThreeCameraConfig`:
   - Vertical FOV converted from radians to degrees
   - Aspect ratio from image dimensions
   - Near/far defaults (0.1 / 1000)
   - Camera-to-world matrix converted to Three.js coordinate conventions (Y-up, right-handed) and laid out in column-major order
2. `threeCameraChange` emits the `ThreeCameraConfig` object. When calibration is invalid or no image is loaded, it emits `null`.
3. The consumer passes the config to the exported `applyThreeCameraConfig` helper, which sets the camera's FOV, aspect, near, far, and world matrix, then calls `updateProjectionMatrix`.
4. The consumer's Three.js scene re-renders with the updated camera — 3D objects now appear correctly positioned relative to the calibration image.

---

## Flow 10 — Camera Distance Scale Override

**Trigger:** Consumer sets the `cameraDistanceScale` input on the component (or the demo slider changes).

1. The consumer binds a numeric value to the `cameraDistanceScale` input (default: 10). This controls how far the camera is placed from the scene origin.
2. On the next solver run, the solver uses this value as the base camera distance scale.
3. Both `calibrationChange` and `threeCameraChange` emit updated values reflecting the new camera position.
4. If a reference distance is also configured in the settings panel, `cameraDistanceScale` acts as the base scale before the reference-distance ratio is applied (existing behaviour preserved).
5. The consumer can change `cameraDistanceScale` at any time; the component reacts immediately.