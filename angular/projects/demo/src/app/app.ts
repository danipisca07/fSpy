import { Component, signal, computed } from '@angular/core'
import { NgIf } from '@angular/common'

import { CalibratorComponent, CameraParameters } from 'fspy-calibrator'

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [NgIf, CalibratorComponent],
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
            (click)="onDownloadJson()"
          >
            Download JSON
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
            (calibrationChange)="onCalibrationChange($event)"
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
  currentCalibration = signal<CameraParameters | null>(null)

  readonly hasCalibration = computed(() => this.currentCalibration() !== null)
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

  onDownloadJson() {
    const calibration = this.currentCalibration()
    if (!calibration) {
      return
    }
    const json = JSON.stringify(calibration, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)

    const a = document.createElement('a')
    a.href = url
    a.download = 'calibration.json'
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
