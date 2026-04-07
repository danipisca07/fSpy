import { Component, EffectRef, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, effect } from '@angular/core'
import { NgIf } from '@angular/common'

import { CalibrationStateService } from './calibration-state.service'
import { SettingsPanelComponent } from './settings-panel/settings-panel.component'
import { ControlPointsCanvasComponent } from './control-points-canvas/control-points-canvas.component'
import { ResultsPanelComponent } from './results-panel/results-panel.component'
import { CameraParameters } from './solver/solver-result'
import { ThreeCameraConfig, createThreeCameraConfig } from './three-camera-config'
import { defaultImageState } from './defaults/image-state'

@Component({
  selector: 'fspy-calibrator',
  standalone: true,
  imports: [NgIf, SettingsPanelComponent, ControlPointsCanvasComponent, ResultsPanelComponent],
  providers: [CalibrationStateService],
  template: `
    <div class="calibrator-root">
      <div class="panel settings-column">
        <fspy-settings-panel></fspy-settings-panel>
      </div>
      <div class="panel canvas-column">
        <fspy-control-points-canvas></fspy-control-points-canvas>
      </div>
      <div class="panel results-column">
        <fspy-results-panel></fspy-results-panel>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }

      .calibrator-root {
        display: flex;
        width: 100%;
        height: 100%;
        overflow: hidden;
      }

      .panel {
        height: 100%;
      }

      .settings-column {
        width: 260px;
        min-width: 260px;
        max-width: 260px;
      }

      .results-column {
        width: 260px;
        min-width: 260px;
        max-width: 260px;
      }

      .canvas-column {
        flex: 1 1 auto;
        min-width: 0;
      }
    `
  ]
})
export class CalibratorComponent implements OnChanges, OnDestroy {
  @Input() imageUrl: string | null = null
  @Input() cameraDistanceScale = 10
  @Output() calibrationChange = new EventEmitter<CameraParameters | null>()
  @Output() threeCameraChange = new EventEmitter<ThreeCameraConfig | null>()

  private solverEffectRef: EffectRef

  constructor(private service: CalibrationStateService) {
    this.solverEffectRef = effect(() => {
      const solverResult = this.service.solverResult()
      const imageState = this.service.imageState()
      const params = solverResult.cameraParameters
      if (!imageState.url || !params) {
        this.calibrationChange.emit(null)
        this.threeCameraChange.emit(null)
      } else {
        this.calibrationChange.emit(params)
        this.threeCameraChange.emit(createThreeCameraConfig(params))
      }
    })
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['imageUrl']) {
      const url = this.imageUrl
      if (!url) {
        this.service.setImageState(structuredClone(defaultImageState))
        this.calibrationChange.emit(null)
        this.threeCameraChange.emit(null)
        return
      }

      const img = new Image()
      img.onload = () => {
        this.service.setImageState({
          url,
          width: img.naturalWidth,
          height: img.naturalHeight,
          data: null
        })
      }
      img.onerror = () => {
        this.service.setImageState(structuredClone(defaultImageState))
        this.calibrationChange.emit(null)
        this.threeCameraChange.emit(null)
      }
      img.src = url
    }

    if (changes['cameraDistanceScale']) {
      this.service.setCameraDistanceScale(this.cameraDistanceScale)
    }
  }

  ngOnDestroy() {
    if (this.solverEffectRef) {
      this.solverEffectRef.destroy()
    }
  }
}
