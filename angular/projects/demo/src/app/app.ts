import { Component, signal, computed } from '@angular/core'
import { NgIf, DecimalPipe } from '@angular/common'

import { CalibratorComponent, CameraParameters, ThreeCameraConfig } from 'fspy-calibrator'

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [NgIf, DecimalPipe, CalibratorComponent],
  styleUrl: './app.css',
  template: `
    <div class="demo-root">
      <header class="toolbar">
        <div class="toolbar-left">
          <button class="toolbar-button" type="button" (click)="onLoadImageClick(fileInput)">
            Load Image…
          </button>
          <button
            class="toolbar-button"
            type="button"
            [disabled]="!hasCalibration()"
            (click)="onDownloadCalibration()"
          >
            ↓ CameraParameters
          </button>
          <button
            class="toolbar-button"
            type="button"
            [disabled]="!hasThreeConfig()"
            (click)="onDownloadThreeConfig()"
          >
            ↓ ThreeCameraConfig
          </button>
          <input
            #fileInput
            type="file"
            accept="image/*"
            class="file-input"
            (change)="onFileSelected($event)"
          />
        </div>
        <div class="toolbar-right">
          <div class="slider-group">
            <label>Camera Distance Scale</label>
            <input
              type="range"
              min="0.1"
              max="1000"
              step="0.1"
              [value]="cameraDistanceScale()"
              (input)="onScaleChange($event)"
            />
            <span class="val">{{ cameraDistanceScale() | number: '1.1-1' }}</span>
          </div>
          <span
            class="status-badge"
            [class.status-valid]="hasCalibration()"
            [class.status-null]="!hasCalibration()"
          >
            {{ statusText() }}
          </span>
        </div>
      </header>

      <main class="main-layout">
        <section class="calibrator-container">
          <fspy-calibrator
            class="calibrator-host"
            [imageUrl]="imageUrl()"
            [cameraDistanceScale]="cameraDistanceScale()"
            (calibrationChange)="onCalibrationChange($event)"
            (threeCameraChange)="onThreeCameraChange($event)"
          >
          </fspy-calibrator>
        </section>

        <aside class="json-panel">
          <div class="json-panel-header">Calibration JSON</div>
          <pre class="json-content">
{{ calibrationJson() }}</pre
          >
        </aside>
      </main>
    </div>
  `
})
export class App {
  imageUrl = signal<string | null>(null)
  cameraDistanceScale = signal(10)
  currentCalibration = signal<CameraParameters | null>(null)
  currentThreeConfig = signal<ThreeCameraConfig | null>(null)

  readonly hasCalibration = computed(() => this.currentCalibration() !== null)
  readonly hasThreeConfig = computed(() => this.currentThreeConfig() !== null)
  readonly statusText = computed(() => (this.hasCalibration() ? 'Valid' : 'Null'))

  onLoadImageClick(input: HTMLInputElement) {
    input.click()
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files && input.files[0]
    if (!file) {
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      if (typeof result === 'string') {
        this.imageUrl.set(result)
      }
    }
    reader.readAsDataURL(file)

    input.value = ''
  }

  onCalibrationChange(value: CameraParameters | null) {
    this.currentCalibration.set(value)
  }

  onThreeCameraChange(value: ThreeCameraConfig | null) {
    this.currentThreeConfig.set(value)
  }

  onScaleChange(event: Event) {
    const input = event.target as HTMLInputElement
    const value = parseFloat(input.value)
    if (!Number.isNaN(value)) {
      this.cameraDistanceScale.set(value)
    }
  }

  onDownloadCalibration() {
    const calibration = this.currentCalibration()
    if (!calibration) {
      return
    }
    const json = JSON.stringify(calibration, null, 2)
    const blob = new Blob([json, '\n'], { type: 'application/json' })
    const url = URL.createObjectURL(blob)

    const a = document.createElement('a')
    a.href = url
    a.download = 'calibration.json'
    a.click()

    URL.revokeObjectURL(url)
  }

  onDownloadThreeConfig() {
    const config = this.currentThreeConfig()
    if (!config) {
      return
    }
    const json = JSON.stringify(config, null, 2)
    const blob = new Blob([json, '\n'], { type: 'application/json' })
    const url = URL.createObjectURL(blob)

    const a = document.createElement('a')
    a.href = url
    a.download = 'three-camera-config.json'
    a.click()

    URL.revokeObjectURL(url)
  }

  calibrationJson(): string {
    const calibration = this.currentCalibration()
    if (!calibration) {
      return 'Awaiting calibration…'
    }
    return JSON.stringify(calibration, null, 2)
  }
}
