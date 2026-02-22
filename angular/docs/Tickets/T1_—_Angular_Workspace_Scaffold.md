# T1 — Angular Workspace Scaffold

## Goal

Create the Angular (use the version already installed on the system, should be 21) workspace at `fSpy/angular/` with two projects: the `fspy-calibrator` library and the `demo` application. This is the foundation all other tickets depend on.

## Scope

### Included
- Initialise an Angular workspace at `fSpy/angular/` using `ng new --no-create-application`
- Generate the `fspy-calibrator` library project (`ng generate library fspy-calibrator`)
- Generate the `demo` application project (`ng generate application demo`)
- Add `konva` as a production dependency
- Configure `tsconfig.json` to match fSpy's existing compiler options (strict mode, `ES2020` target, `esModuleInterop`)
- Add a root `README.md` in `fSpy/angular/` describing the workspace structure and how to run the demo

### Explicitly out
- No source files beyond scaffolding boilerplate
- No component or service code

## Acceptance Criteria
- `ng build fspy-calibrator` completes without errors on a clean install
- `ng serve demo` starts the dev server without errors
- `konva` is importable in the library (`import Konva from 'konva'` resolves)
- The workspace `tsconfig.json` has `strict: true` and `target: ES2020`

## References
- `spec:6b3208f0-528c-4713-be56-93d9b3e16bc7/fb705587-016b-4b19-a64e-e8635c7248cd` — Tech Plan: Architectural Approach