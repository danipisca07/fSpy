import { Component } from '@angular/core'
import { NgForOf, NgIf } from '@angular/common'

import { CalibrationStateService } from '../calibration-state.service'
import { Axis, PrincipalPointMode2VP, ReferenceDistanceUnit } from '../types/calibration-settings'
import { Overlay3DGuide } from '../types/global-settings'

@Component({
  selector: 'fspy-settings-panel',
  standalone: true,
  imports: [NgForOf, NgIf],
  templateUrl: './settings-panel.component.html',
  styleUrls: ['./settings-panel.component.css']
})
export class SettingsPanelComponent {
  readonly axisOptions = [
    { label: '+x', value: Axis.PositiveX },
    { label: '-x', value: Axis.NegativeX },
    { label: '+y', value: Axis.PositiveY },
    { label: '-y', value: Axis.NegativeY },
    { label: '+z', value: Axis.PositiveZ },
    { label: '-z', value: Axis.NegativeZ }
  ]

  readonly referenceAxisOptions = [
    { label: 'None', value: 'None' as 'None' | Axis },
    { label: 'x', value: Axis.PositiveX },
    { label: 'y', value: Axis.PositiveY },
    { label: 'z', value: Axis.PositiveZ }
  ]

  readonly referenceDistanceUnitOptions = [
    { label: 'No unit', value: ReferenceDistanceUnit.None },
    { label: 'Millimeters', value: ReferenceDistanceUnit.Millimeters },
    { label: 'Centimeters', value: ReferenceDistanceUnit.Centimeters },
    { label: 'Meters', value: ReferenceDistanceUnit.Meters },
    { label: 'Kilometers', value: ReferenceDistanceUnit.Kilometers },
    { label: 'Inches', value: ReferenceDistanceUnit.Inches },
    { label: 'Feet', value: ReferenceDistanceUnit.Feet },
    { label: 'Miles', value: ReferenceDistanceUnit.Miles }
  ]

  readonly overlayGuideOptions = [
    { label: 'Off', value: Overlay3DGuide.None },
    { label: 'Box', value: Overlay3DGuide.Box },
    { label: 'yz grid floor', value: Overlay3DGuide.YZGridFloor },
    { label: 'xz grid floor', value: Overlay3DGuide.ZXGridFloor },
    { label: 'xy grid floor', value: Overlay3DGuide.XYGridFloor }
  ]

  readonly PrincipalPointMode2VP = PrincipalPointMode2VP

  constructor(private service: CalibrationStateService) {}

  get calibrationSettingsBase() {
    return this.service.calibrationSettingsBase()
  }

  get calibrationSettings2VP() {
    return this.service.calibrationSettings2VP()
  }

  get globalSettings() {
    return this.service.globalSettings()
  }

  get referenceDistanceAxisOptionValue(): string {
    const axis = this.calibrationSettingsBase.referenceDistanceAxis
    if (!axis) {
      return 'None'
    }
    return axis
  }

  get isReferenceDistanceEnabled(): boolean {
    return this.calibrationSettingsBase.referenceDistanceAxis !== null
  }

  get isDimImageChecked(): boolean {
    return this.globalSettings.imageOpacity < 1
  }

  onVp1AxisChange(value: string) {
    this.service.setFirstVanishingPointAxis(value as Axis)
  }

  onVp2AxisChange(value: string) {
    this.service.setSecondVanishingPointAxis(value as Axis)
  }

  onReferenceAxisChange(value: string) {
    if (value === 'None') {
      this.service.setReferenceDistanceAxis(null)
    } else {
      this.service.setReferenceDistanceAxis(value as Axis)
    }
  }

  onReferenceDistanceValueChange(rawValue: string) {
    const value = parseFloat(rawValue)
    if (!Number.isNaN(value)) {
      this.service.setReferenceDistanceValue(value)
    }
  }

  onReferenceDistanceUnitChange(value: string) {
    this.service.setReferenceDistanceUnit(value as ReferenceDistanceUnit)
  }

  onPrincipalPointModeChange(value: string) {
    this.service.setPrincipalPointMode(value as PrincipalPointMode2VP)
  }

  onRectangleModeChange(checked: boolean) {
    this.service.setRectangleModeEnabled(checked)
  }

  onOverlayGuideChange(value: string) {
    this.service.setOverlay3DGuide(value as Overlay3DGuide)
  }

  onDimImageChange(checked: boolean) {
    this.service.setImageOpacity(checked ? 0.2 : 1.0)
  }
}
