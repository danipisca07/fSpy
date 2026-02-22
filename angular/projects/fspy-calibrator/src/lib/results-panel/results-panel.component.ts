import { Component } from '@angular/core'
import { NgForOf, NgIf, NgClass } from '@angular/common'

import { CalibrationStateService } from '../calibration-state.service'
import { SolverResult, CameraParameters } from '../solver/solver-result'
import MathUtil from '../solver/math-util'
import CoordinatesUtil, { ImageCoordinateFrame } from '../solver/coordinates-util'
import Point2D from '../solver/point-2d'
import { FieldOfViewFormat, OrientationFormat, PrincipalPointFormat } from '../types/result-display-settings'
import { Palette } from '../style/palette'

@Component({
  selector: 'fspy-results-panel',
  standalone: true,
  imports: [NgForOf, NgIf, NgClass],
  templateUrl: './results-panel.component.html',
  styleUrls: ['./results-panel.component.css']
})
export class ResultsPanelComponent {
  readonly FieldOfViewFormat = FieldOfViewFormat
  readonly OrientationFormat = OrientationFormat
  readonly PrincipalPointFormat = PrincipalPointFormat

  constructor(private service: CalibrationStateService) {}

  get solverResult(): SolverResult {
    return this.service.solverResult()
  }

  get cameraParameters(): CameraParameters | null {
    return this.solverResult.cameraParameters
  }

  get imageState() {
    return this.service.imageState()
  }

  get resultDisplaySettings() {
    return this.service.resultDisplaySettings()
  }

  get hasImageLoaded(): boolean {
    return !!this.imageState.url
  }

  get hasErrors(): boolean {
    return this.solverResult.errors.length > 0
  }

  get hasWarnings(): boolean {
    return this.solverResult.warnings.length > 0
  }

  get isResultValid(): boolean {
    return !!this.cameraParameters
  }

  get fieldOfViewIsDegrees(): boolean {
    return this.resultDisplaySettings.fieldOfViewFormat === FieldOfViewFormat.Degrees
  }

  get horizontalFieldOfView(): number | null {
    const params = this.cameraParameters
    if (!params) {
      return null
    }
    const factor = this.fieldOfViewIsDegrees ? 180 / Math.PI : 1
    return factor * params.horizontalFieldOfView
  }

  get verticalFieldOfView(): number | null {
    const params = this.cameraParameters
    if (!params) {
      return null
    }
    const factor = this.fieldOfViewIsDegrees ? 180 / Math.PI : 1
    return factor * params.verticalFieldOfView
  }

  get cameraPosition(): { x: number; y: number; z: number } | null {
    const params = this.cameraParameters
    if (!params) {
      return null
    }
    return {
      x: params.cameraTransform.matrix[0][3],
      y: params.cameraTransform.matrix[1][3],
      z: params.cameraTransform.matrix[2][3]
    }
  }

  get orientationComponents(): { x: number; y: number; z: number; w: number; labelW: string } | null {
    const params = this.cameraParameters
    if (!params) {
      return null
    }
    const displayFormat = this.resultDisplaySettings.orientationFormat
    const displayAxisAngle = displayFormat !== OrientationFormat.Quaterion
    const transform = params.cameraTransform
    const componentsArray = displayAxisAngle
      ? MathUtil.matrixToAxisAngle(transform)
      : MathUtil.matrixToQuaternion(transform)

    let angleOrW = componentsArray[3]
    if (displayFormat === OrientationFormat.AxisAngleDegrees) {
      angleOrW = (180 * angleOrW) / Math.PI
    }

    return {
      x: componentsArray[0],
      y: componentsArray[1],
      z: componentsArray[2],
      w: angleOrW,
      labelW: displayAxisAngle ? 'Angle' : 'w'
    }
  }

  get principalPointDisplay(): Point2D | null {
    const params = this.cameraParameters
    if (!params) {
      return null
    }
    let position = params.principalPoint
    switch (this.resultDisplaySettings.principalPointFormat) {
      case PrincipalPointFormat.Absolute:
        position = CoordinatesUtil.convert(
          position,
          ImageCoordinateFrame.ImagePlane,
          ImageCoordinateFrame.Absolute,
          params.imageWidth,
          params.imageHeight
        )
        break
      case PrincipalPointFormat.Relative:
        position = CoordinatesUtil.convert(
          position,
          ImageCoordinateFrame.ImagePlane,
          ImageCoordinateFrame.Relative,
          params.imageWidth,
          params.imageHeight
        )
        break
    }
    return position
  }

  get relativeFocalLength(): number | null {
    const params = this.cameraParameters
    if (!params) {
      return null
    }
    return params.relativeFocalLength
  }

  async copyText(text: string) {
    if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text)
      } catch {
        // ignore
      }
    }
  }

  onFieldOfViewFormatChange(value: string) {
    this.service.setFieldOfViewFormat(value as FieldOfViewFormat)
  }

  onOrientationFormatChange(value: string) {
    this.service.setOrientationFormat(value as OrientationFormat)
  }

  onPrincipalPointFormatChange(value: string) {
    this.service.setPrincipalPointFormat(value as PrincipalPointFormat)
  }

  onDisplayAbsoluteFocalLengthChange(checked: boolean) {
    this.service.setDisplayAbsoluteFocalLength(checked)
  }

  get okBadgeText(): string {
    return 'OK'
  }

  get errorColor(): string {
    return Palette.red
  }

  get warningColor(): string {
    return Palette.orange
  }

  get okColor(): string {
    return Palette.green
  }
}
