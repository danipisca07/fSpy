# T5 — SettingsPanelComponent

## Goal

Implement the left settings panel — a thin Angular component that renders all of fSpy's 2VP settings controls and wires them to `CalibrationStateService` mutators.

## Scope

### Controls to implement (matching fSpy's `settings-panel.tsx` exactly)

| Control | Type | Behaviour |
|---|---|---|
| Number of vanishing points | `<select>` | Visible, **disabled**, locked to value `2` |
| VP1 axis | `<select>` | Options: `+x -x +y -y +z -z`; calls `setVanishingPointAxis(0, axis)` |
| VP2 axis | `<select>` | Options: `+x -x +y -y +z -z`; calls `setVanishingPointAxis(1, axis)` |
| Reference distance axis | `<select>` | Options: `None x y z`; calls `setReferenceDistanceAxis(axis)` |
| Reference distance value | numeric input | Visible only when axis ≠ None; calls `setReferenceDistanceValue(value)` |
| Reference distance unit | `<select>` | Visible only when axis ≠ None; calls `setReferenceDistanceUnit(unit)` |
| Principal point mode | `<select>` | Options: `Image midpoint / Manual / From 3rd vanishing point`; calls `setPrincipalPointMode(mode)` |
| Rectangle mode | `<input type="checkbox">` | Calls `setRectangleModeEnabled(checked)` |
| 3D guide | `<select>` | Options: `Off / Box / yz grid floor / xz grid floor / xy grid floor`; calls `setOverlay3DGuide(guide)` |
| Dim image | `<input type="checkbox">` | Calls `setImageOpacity(checked ? 0.2 : 1.0)` |

### Styling
- Dark theme matching fSpy's palette (`palette.ts` colours)
- Panel is scrollable if content overflows

### No local state
- All controls read their current value from `CalibrationStateService` signals via `computed()` or direct signal reads
- No `[(ngModel)]` or local component state

## Acceptance Criteria
- All controls render with correct initial values (matching fSpy defaults)
- Changing any control updates the corresponding signal in `CalibrationStateService`
- "Number of vanishing points" select is visually disabled and cannot be changed
- Reference distance value/unit inputs appear and disappear based on the axis selection
- `ng build fspy-calibrator` compiles cleanly

## References
- `spec:6b3208f0-528c-4713-be56-93d9b3e16bc7/d2ae78d3-62e1-4693-86ad-dc7e79860484` — Core Flows: Layout Overview
- `file:src/gui/components/settings-panel/settings-panel.tsx`
- `file:src/gui/components/settings-panel/axis-dropdown.tsx`
- `file:src/gui/components/settings-panel/reference-distance-form.tsx`
- `file:src/gui/components/settings-panel/overlay-3d-guide-dropdown.tsx`