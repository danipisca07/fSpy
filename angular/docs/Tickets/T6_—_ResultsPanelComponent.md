# T6 — ResultsPanelComponent

## Goal

Implement the right results panel — reads `solverResult` and `resultDisplaySettings` signals and displays errors/warnings, camera parameter readouts, format toggles, and copy-to-clipboard actions. Mirrors fSpy's `result-panel.tsx`.

## Scope

### Errors / warnings section
- Reads `solverResult.errors` and `solverResult.warnings`
- Displays each as a styled list item (errors in red, warnings in amber)
- When no errors/warnings: shows a green "OK" badge

### Camera parameter sections (visible only when solver result is valid)

| Section | Fields | Format options |
|---|---|---|
| Field of view | Horizontal FOV, Vertical FOV | Degrees / Radians toggle |
| Camera position | x, y, z | — |
| Camera orientation | Axis-angle or Quaternion | Toggle between representations |
| Principal point | x, y | Absolute pixels / Relative (0–1) toggle |
| Focal length | Relative focal length | Optional display (toggle) |

### Copy buttons
- Each numeric value (or group) has a **Copy** button
- Clicking copies the formatted value to the clipboard via `navigator.clipboard.writeText()`

### Format toggles
- Format preference changes write to `resultDisplaySettings` signal via `CalibrationStateService`
- Format toggles do **not** trigger a solver re-run

### Styling
- Dark theme matching fSpy's palette
- Panel is scrollable

## Acceptance Criteria
- Errors and warnings from `solverResult` are displayed correctly
- All camera parameter sections render with correct values from `solverResult`
- Format toggles switch between representations correctly
- Copy buttons write the correct formatted value to the clipboard
- Panel shows "No image loaded" when `imageState.url` is null
- `ng build fspy-calibrator` compiles cleanly

## References
- `spec:6b3208f0-528c-4713-be56-93d9b3e16bc7/d2ae78d3-62e1-4693-86ad-dc7e79860484` — [Core Flow 6](angular\docs\Core_Flows_—_Angular_fSpy_Camera_Calibration_Component.md) 
- `file:src/gui/components/result-panel/result-panel.tsx`
- `file:src/gui/components/result-panel/table-row.tsx`
- `file:src/gui/components/result-panel/bullet-list.tsx`
- `file:src/gui/containers/result-container.tsx`