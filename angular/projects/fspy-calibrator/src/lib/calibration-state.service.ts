import { Injectable, WritableSignal, effect, signal } from '@angular/core'

import { GlobalSettings, Overlay3DGuide } from './types/global-settings'
import { CalibrationSettingsBase, CalibrationSettings2VP, PrincipalPointMode2VP, Axis, ReferenceDistanceUnit } from './types/calibration-settings'
import { ControlPointsStateBase, ControlPointsState2VP } from './types/control-points-state'
import { ImageState } from './types/image-state'
import { ResultDisplaySettings, OrientationFormat, PrincipalPointFormat, FieldOfViewFormat } from './types/result-display-settings'
import { SolverResult } from './solver/solver-result'
import Solver from './solver/solver'
import Point2D from './solver/point-2d'
import { defaultGlobalSettings } from './defaults/global-settings'
import { defaultCalibrationSettingsBase, defaultCalibrationSettings2VP } from './defaults/calibration-settings'
import { defaultControlPointsStateBase, defaultControlPointsState2VP } from './defaults/control-points-state'
import { defaultImageState } from './defaults/image-state'
import { defaultSolverResult } from './defaults/solver-result'
import { defaultResultDisplaySettings } from './defaults/result-display-settings'

@Injectable()
export class CalibrationStateService {
  globalSettings: WritableSignal<GlobalSettings> = signal(structuredClone(defaultGlobalSettings))
  calibrationSettingsBase: WritableSignal<CalibrationSettingsBase> = signal(structuredClone(defaultCalibrationSettingsBase))
  calibrationSettings2VP: WritableSignal<CalibrationSettings2VP> = signal(structuredClone(defaultCalibrationSettings2VP))
  controlPointsStateBase: WritableSignal<ControlPointsStateBase> = signal(structuredClone(defaultControlPointsStateBase))
  controlPointsState2VP: WritableSignal<ControlPointsState2VP> = signal(structuredClone(defaultControlPointsState2VP))
  imageState: WritableSignal<ImageState> = signal(structuredClone(defaultImageState))
  cameraDistanceScale: WritableSignal<number> = signal(Solver.DEFAULT_CAMERA_DISTANCE_SCALE)
  solverResult: WritableSignal<SolverResult> = signal(structuredClone(defaultSolverResult))
  resultDisplaySettings: WritableSignal<ResultDisplaySettings> = signal(structuredClone(defaultResultDisplaySettings))

  constructor() {
    effect(() => {
      const imgState = this.imageState()
      const settingsBase = this.calibrationSettingsBase()
      const settings2VP = this.calibrationSettings2VP()
      const cpBase = this.controlPointsStateBase()
      const cp2VP = this.controlPointsState2VP()
      const cameraDistanceScale = this.cameraDistanceScale()

      setTimeout(() => {
        const result = Solver.solve2VP(settingsBase, settings2VP, cpBase, cp2VP, imgState, cameraDistanceScale)
        this.solverResult.set(result)
      }, 0)
    })
  }

  setFirstVanishingPointControlPoint(segmentIndex: number, pointIndex: number, position: Point2D) {
    this.controlPointsStateBase.update(state => {
      const lineSegments = state.firstVanishingPoint.lineSegments.map((segment, index) => {
        if (index !== segmentIndex) {
          return segment
        }
        const segmentCopy = [...segment]
        segmentCopy[pointIndex] = position
        return segmentCopy as typeof segment
      }) as typeof state.firstVanishingPoint.lineSegments

      return {
        ...state,
        firstVanishingPoint: {
          ...state.firstVanishingPoint,
          lineSegments
        }
      }
    })
  }

  setOrigin(position: Point2D) {
    this.controlPointsStateBase.update(state => ({
      ...state,
      origin: position
    }))
  }

  setPrincipalPoint(position: Point2D) {
    this.controlPointsStateBase.update(state => ({
      ...state,
      principalPoint: position
    }))
  }

  setReferenceDistanceAnchor(position: Point2D) {
    this.controlPointsStateBase.update(state => ({
      ...state,
      referenceDistanceAnchor: position
    }))
  }

  setReferenceDistanceHandle(handleIndex: number, offset: number) {
    this.controlPointsStateBase.update(state => {
      const offsets = [...state.referenceDistanceHandleOffsets]
      offsets[handleIndex] = offset
      return {
        ...state,
        referenceDistanceHandleOffsets: offsets as [number, number]
      }
    })
  }

  setSecondVanishingPointControlPoint(segmentIndex: number, pointIndex: number, position: Point2D) {
    this.controlPointsState2VP.update(state => {
      const lineSegments = state.secondVanishingPoint.lineSegments.map((segment, index) => {
        if (index !== segmentIndex) {
          return segment
        }
        const segmentCopy = [...segment]
        segmentCopy[pointIndex] = position
        return segmentCopy as typeof segment
      }) as typeof state.secondVanishingPoint.lineSegments

      return {
        ...state,
        secondVanishingPoint: {
          ...state.secondVanishingPoint,
          lineSegments
        }
      }
    })
  }

  setThirdVanishingPointControlPoint(segmentIndex: number, pointIndex: number, position: Point2D) {
    this.controlPointsState2VP.update(state => {
      const lineSegments = state.thirdVanishingPoint.lineSegments.map((segment, index) => {
        if (index !== segmentIndex) {
          return segment
        }
        const segmentCopy = [...segment]
        segmentCopy[pointIndex] = position
        return segmentCopy as typeof segment
      }) as typeof state.thirdVanishingPoint.lineSegments

      return {
        ...state,
        thirdVanishingPoint: {
          ...state.thirdVanishingPoint,
          lineSegments
        }
      }
    })
  }

  setRectangleModeEnabled(enabled: boolean) {
    this.calibrationSettings2VP.update(state => ({
      ...state,
      quadModeEnabled: enabled
    }))
  }

  setPrincipalPointMode(mode: PrincipalPointMode2VP) {
    this.calibrationSettings2VP.update(state => ({
      ...state,
      principalPointMode: mode
    }))
  }

  setFirstVanishingPointAxis(axis: Axis) {
    this.calibrationSettingsBase.update(state => ({
      ...state,
      firstVanishingPointAxis: axis
    }))
  }

  setSecondVanishingPointAxis(axis: Axis) {
    this.calibrationSettingsBase.update(state => ({
      ...state,
      secondVanishingPointAxis: axis
    }))
  }

  setReferenceDistanceAxis(axis: Axis | null) {
    this.calibrationSettingsBase.update(state => ({
      ...state,
      referenceDistanceAxis: axis
    }))
  }

  setReferenceDistanceValue(value: number) {
    this.calibrationSettingsBase.update(state => ({
      ...state,
      referenceDistance: value
    }))
  }

  setReferenceDistanceUnit(unit: ReferenceDistanceUnit) {
    this.calibrationSettingsBase.update(state => ({
      ...state,
      referenceDistanceUnit: unit
    }))
  }

  setImageOpacity(opacity: number) {
    this.globalSettings.update(state => ({
      ...state,
      imageOpacity: opacity
    }))
  }

  setOverlay3DGuide(guide: Overlay3DGuide) {
    this.globalSettings.update(state => ({
      ...state,
      overlay3DGuide: guide
    }))
  }

  setImageState(state: ImageState) {
    this.imageState.set(state)
  }

  setCameraDistanceScale(cameraDistanceScale: number) {
    this.cameraDistanceScale.set(cameraDistanceScale)
  }

  setOrientationFormat(format: OrientationFormat) {
    this.resultDisplaySettings.update(state => ({
      ...state,
      orientationFormat: format
    }))
  }

  setPrincipalPointFormat(format: PrincipalPointFormat) {
    this.resultDisplaySettings.update(state => ({
      ...state,
      principalPointFormat: format
    }))
  }

  setFieldOfViewFormat(format: FieldOfViewFormat) {
    this.resultDisplaySettings.update(state => ({
      ...state,
      fieldOfViewFormat: format
    }))
  }

  setDisplayAbsoluteFocalLength(display: boolean) {
    this.resultDisplaySettings.update(state => ({
      ...state,
      displayAbsoluteFocalLength: display
    }))
  }
}
