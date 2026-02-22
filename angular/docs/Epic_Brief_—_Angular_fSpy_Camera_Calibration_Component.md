# Epic Brief — Angular fSpy Camera Calibration Component

## Summary

This Epic ports the core camera calibration capability of the open-source [fSpy](https://github.com/stuffmatic/fSpy) desktop application into a self-contained, reusable Angular 17+ component. fSpy lets users recover a camera's 3D orientation and field of view from a single 2D photograph by placing vanishing-point guide lines on the image. The Angular component exposes this capability through a minimal programmatic API — one `@Input()` for the image, one `@Output()` for the resulting camera parameters — while keeping the full interactive UI (including the left settings panel, centre canvas, and right results panel) internal to the component. A lightweight demo application ships alongside the component to allow standalone testing without any parent app.

## Context & Problem

### Who is affected

Developers building Angular applications that need to match a virtual 3D camera to a real-world photograph — for example, AR overlays, architectural visualisation, scene reconstruction, or any tool that needs to composite 3D content onto a background image.

### Current pain

fSpy solves the calibration problem well, but it is a standalone Electron desktop app. There is no way to embed its calibration workflow inside a web application or Angular project. Developers who need this capability must either run fSpy separately and manually copy the exported JSON, or re-implement the non-trivial vanishing-point mathematics from scratch.

### Where in the product

This is a new, standalone Angular component library (`fspy-calibrator`) created inside the existing fSpy repository at `fSpy/angular/`. It has no dependency on the Electron shell or Redux store of the original app. The pure TypeScript solver and type definitions from fSpy are reused verbatim; only the React/Redux/Electron layer is replaced with Angular equivalents.

## Goals

1. Provide a drop-in Angular component that reproduces fSpy's 2-vanishing-point calibration workflow entirely in the browser.
2. Keep the parent app integration surface as small as possible: pass in an image, receive camera parameters.
3. Ship a demo app that lets a developer load an image, run the calibration, and download the resulting JSON — with zero parent-app code required.

## Success Criteria

1. **UI parity (2VP only):** The embedded experience matches fSpy's 2VP workflow, including the results panel and the ability to enable/disable rectangle mode.
2. **Numerical parity:** For the same image and identical internal calibration state (control points + settings), the component emits `CameraParameters` numerically matching fSpy, within an absolute tolerance of **≤ 1e-4** for every numeric field (including transforms, FOV values, principal point, etc.).
3. **2VP-only constraint:** The "Number of vanishing points" control may be visible but is **locked to 2** (disabled), i.e. 1VP calibration is not supported in this Epic.

## Out of Scope

- Enabling 1-vanishing-point calibration mode (2VP only for this Epic)
- Publishing the library to npm
- Server-side rendering (SSR)
- Mobile / touch interaction optimisation
