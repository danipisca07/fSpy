// @vitest-environment node
import Solver from '../lib/solver/solver'
import { ImageState } from '../lib/types/image-state'
import { CameraParameters } from '../lib/solver/solver-result'
import { defaultImageState } from '../lib/defaults/image-state'
import { FspyFileParser } from './fspy-file-parser'

const TOLERANCE = 1e-4

function makeImageState(expected: CameraParameters | null): ImageState {
  if (!expected) {
    return { ...defaultImageState }
  }
  return {
    width: expected.imageWidth,
    height: expected.imageHeight,
    url: null,
    data: null
  }
}

function expectClose(actual: number, expected: number, _field: string) {
  const diff = Math.abs(actual - expected)
  expect(diff).toBeLessThanOrEqual(TOLERANCE)
}

function assertCameraParametersClose(actual: CameraParameters, expected: CameraParameters) {
  expectClose(actual.horizontalFieldOfView, expected.horizontalFieldOfView, 'horizontalFieldOfView')
  expectClose(actual.verticalFieldOfView, expected.verticalFieldOfView, 'verticalFieldOfView')
  expectClose(actual.relativeFocalLength, expected.relativeFocalLength, 'relativeFocalLength')

  expectClose(actual.imageWidth, expected.imageWidth, 'imageWidth')
  expectClose(actual.imageHeight, expected.imageHeight, 'imageHeight')

  expectClose(actual.principalPoint.x, expected.principalPoint.x, 'principalPoint.x')
  expectClose(actual.principalPoint.y, expected.principalPoint.y, 'principalPoint.y')

  for (let i = 0; i < 3; i++) {
    expectClose(actual.vanishingPoints[i].x, expected.vanishingPoints[i].x, `vanishingPoints[${i}].x`)
    expectClose(actual.vanishingPoints[i].y, expected.vanishingPoints[i].y, `vanishingPoints[${i}].y`)
  }

  const expectedViewMatrix = expected.viewTransform && expected.viewTransform.matrix
  const expectedCameraMatrix = expected.cameraTransform && expected.cameraTransform.matrix

  if (expectedViewMatrix && expectedCameraMatrix) {
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        expectClose(
          actual.viewTransform.matrix[row][col],
          expectedViewMatrix[row][col],
          `viewTransform[${row}][${col}]`
        )
        expectClose(
          actual.cameraTransform.matrix[row][col],
          expectedCameraMatrix[row][col],
          `cameraTransform[${row}][${col}]`
        )
      }
    }
  }
}

interface ParityCase {
  fileName: string
  description: string
}

const PARITY_CASES: ParityCase[] = [
  { fileName: 'defaults.fspy', description: 'default state baseline' },
  { fileName: 'canoneos60d_24mm.fspy', description: 'Canon EOS 60D 24mm preset' },
  { fileName: 'canon5d_16mm.fspy', description: 'Canon 5D 16mm preset' },
  { fileName: 'iphone6plus.fspy', description: 'iPhone 6 Plus preset' },
  { fileName: 'quad-problem.fspy', description: 'rectangle mode' },
  { fileName: 'quad-problem-2.fspy', description: 'rectangle mode variant 2' },
  { fileName: 'quad-problem-3.fspy', description: 'rectangle mode variant 3' },
  { fileName: 'quad-problem-4.fspy', description: 'rectangle mode variant 4' },
  { fileName: 'pp problem.fspy', description: 'manual principal point' },
  { fileName: 'pp problem landscape.fspy', description: 'manual principal point, landscape' },
  { fileName: 'ref_distance_in_yards.fspy', description: 'reference distance' }
]

describe('Solver parity with fSpy .fspy files (2VP)', () => {
  for (const testCase of PARITY_CASES) {
    it(`matches cameraParameters for ${testCase.fileName} (${testCase.description})`, () => {
      const savedState = FspyFileParser.parseTestDataFile(testCase.fileName)
      const expected = savedState.cameraParameters
      const imageState = makeImageState(expected)
      const result = Solver.solve2VP(
        savedState.calibrationSettingsBase,
        savedState.calibrationSettings2VP,
        savedState.controlPointsStateBase,
        savedState.controlPointsState2VP,
        imageState,
        Solver.DEFAULT_CAMERA_DISTANCE_SCALE
      )

      if (expected === null) {
        expect(result.cameraParameters).toBeNull()
      } else {
        expect(result.cameraParameters).not.toBeNull()
        assertCameraParametersClose(result.cameraParameters!, expected)
      }
    })
  }

  it.skip('1 vp control test.fspy is out of scope (1VP)', () => {
    // 1VP parity tests are intentionally skipped per T8 ticket.
  })
})
