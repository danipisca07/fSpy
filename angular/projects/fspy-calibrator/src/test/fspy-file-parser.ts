import { readFileSync } from 'fs'
import * as path from 'path'

import { CalibrationSettingsBase, CalibrationSettings2VP } from '../lib/types/calibration-settings'
import { ControlPointsStateBase, ControlPointsState2VP } from '../lib/types/control-points-state'
import { CameraParameters } from '../lib/solver/solver-result'

export interface SavedState2VP {
  calibrationSettingsBase: CalibrationSettingsBase
  calibrationSettings2VP: CalibrationSettings2VP
  controlPointsStateBase: ControlPointsStateBase
  controlPointsState2VP: ControlPointsState2VP
  cameraParameters: CameraParameters | null
}

export class FspyFileParser {
  static parseTestDataFile(fileName: string): SavedState2VP {
    const angularRoot = process.cwd()
    const repoRoot = path.resolve(angularRoot, '..')
    const fullPath = path.resolve(repoRoot, 'test_data', fileName)
    const buffer = readFileSync(fullPath)
    return this.parseBuffer(buffer)
  }

  static parseBuffer(buffer: Buffer): SavedState2VP {
    if (buffer.length < 16) {
      throw new Error('Invalid .fspy file: too small')
    }

    const magic = buffer.subarray(0, 4).toString('ascii')
    if (magic !== 'fspy') {
      throw new Error('Invalid .fspy file: missing magic header')
    }

    const version = buffer.readUInt32LE(4)
    const stateSize = buffer.readUInt32LE(8)
    const imageSize = buffer.readUInt32LE(12)

    const stateStart = 16
    const stateEnd = stateStart + stateSize
    if (buffer.length < stateEnd + imageSize) {
      throw new Error('Invalid .fspy file: truncated payload')
    }

    const stateJson = buffer.subarray(stateStart, stateEnd).toString('utf8')
    const parsed = JSON.parse(stateJson) as any

    const savedState: SavedState2VP = {
      calibrationSettingsBase: parsed.calibrationSettingsBase,
      calibrationSettings2VP: parsed.calibrationSettings2VP,
      controlPointsStateBase: parsed.controlPointsStateBase,
      controlPointsState2VP: parsed.controlPointsState2VP,
      cameraParameters: parsed.cameraParameters ?? null
    }

    return savedState
  }
}

