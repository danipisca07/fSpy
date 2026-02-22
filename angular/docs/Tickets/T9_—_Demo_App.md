# T9 — Demo App

## Goal

Implement the `demo` application — a minimal Angular app that exercises the `<fspy-calibrator>` component's public API and lets a developer load an image, run calibration, and download the resulting JSON.

## Scope

### DemoAppComponent layout

```
┌─────────────────────────────────────────────────────────────┐
│ Toolbar: [Load Image…] [Download JSON] [status badge]        │
├──────────────────────────────────────┬──────────────────────┤
│                                      │  calibrationChange   │
│   <fspy-calibrator [imageUrl]="…"    │  output (JSON panel) │
│     (calibrationChange)="onCalib()"  │                      │
│   />                                 │  <pre>{ ... }</pre>  │
│                                      │                      │
└──────────────────────────────────────┴──────────────────────┘
```

### Toolbar
- **Load Image…** button — triggers a hidden `<input type="file" accept="image/*">`, reads the selected file as a data URL via `FileReader`, sets it on the `imageUrl` signal
- **Download JSON** button — disabled when `currentCalibration` is null; triggers a browser download of `calibration.json` containing the current `CameraParameters` as pretty-printed JSON
- **Status badge** — green "Valid" when `currentCalibration` is non-null; red "Null" when null

### JSON panel (right sidebar)
- Displays the live `CameraParameters` JSON output from `calibrationChange` in a `<pre>` block
- Updates on every `calibrationChange` event
- Shows "Awaiting calibration…" placeholder when null

### Component wiring
- `imageUrl` is a local signal in `DemoAppComponent`; bound to `<fspy-calibrator [imageUrl]="imageUrl()">`
- `(calibrationChange)="onCalibrationChange($event)"` stores the result in `currentCalibration` signal

### Styling
- Dark theme consistent with fSpy's palette
- The `<fspy-calibrator>` fills the available space (flex-grow)
- The JSON panel has a fixed width (~280px) and scrolls independently

## Acceptance Criteria
- Clicking "Load Image…" opens a file picker; selecting an image displays it in the calibrator
- `calibrationChange` events update the JSON panel in real time
- Status badge correctly reflects valid/null state
- "Download JSON" saves a valid `calibration.json` file
- "Download JSON" is disabled when no valid calibration is available
- `ng serve demo` runs the app in the browser with no console errors

## References
- `spec:6b3208f0-528c-4713-be56-93d9b3e16bc7/d2ae78d3-62e1-4693-86ad-dc7e79860484` — Core Flow 8 (Demo App wireframe)
- `spec:6b3208f0-528c-4713-be56-93d9b3e16bc7/fb705587-016b-4b19-a64e-e8635c7248cd` — Tech Plan: DemoAppComponent