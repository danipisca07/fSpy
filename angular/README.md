## fSpy Angular Workspace

This directory contains the Angular workspace used for the fSpy camera calibration port. It targets Angular 21 and TypeScript ES2020 with strict type checking.

The workspace is configured as a multi-project setup:

- A reusable calibration library
- A demo application that exercises the library API

## Projects

- Library: `fspy-calibrator`
  - Location: `projects/fspy-calibrator/`
  - Build command:
    - From `fSpy/angular/`:
      - `ng build fspy-calibrator`
  - Output: `dist/fspy-calibrator/`

- Demo application: `demo`
  - Location: `projects/demo/`
  - Development server command:
    - From `fSpy/angular/`:
      - `ng serve demo`
  - Default URL: `http://localhost:4200/`

## Getting started

From the repository root:

1. Change into the Angular workspace:
   - `cd angular`
2. Install dependencies (first time only):
   - `npm install`
3. Run the demo application:
   - `ng serve demo`

After the server starts, open `http://localhost:4200/` in a browser. The page reloads automatically when you change source files.

## Library usage

The `fspy-calibrator` project is published as a buildable Angular library. Its compiled output lives under `dist/fspy-calibrator/` after running `ng build fspy-calibrator`. Other tickets will wire this library into the demo app and define the public API surface.
