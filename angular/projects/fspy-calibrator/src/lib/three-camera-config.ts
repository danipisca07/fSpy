import { CameraParameters } from './solver/solver-result'

export interface ThreeCameraConfig {
  fov: number
  aspect: number
  near: number
  far: number
  matrixWorldElements: number[]
}

function createMatrixWorldElements(cameraTransform: CameraParameters['cameraTransform']): number[] {
  const matrix = cameraTransform.matrix
  const elements: number[] = []
  for (let columnIndex = 0; columnIndex < 4; columnIndex++) {
    for (let rowIndex = 0; rowIndex < 4; rowIndex++) {
      elements.push(matrix[rowIndex][columnIndex])
    }
  }
  return elements
}

export function createThreeCameraConfig(parameters: CameraParameters): ThreeCameraConfig {
  const fov = (parameters.verticalFieldOfView * 180) / Math.PI
  const aspect = parameters.imageWidth / parameters.imageHeight
  const near = 0.1
  const far = 1000
  const matrixWorldElements = createMatrixWorldElements(parameters.cameraTransform)
  return {
    fov,
    aspect,
    near,
    far,
    matrixWorldElements
  }
}

export function applyThreeCameraConfig(
  camera: {
    fov: number
    aspect: number
    near: number
    far: number
    matrixAutoUpdate: boolean
    matrixWorld: {
      fromArray(elements: number[]): void
    }
    updateProjectionMatrix(): void
  },
  config: ThreeCameraConfig
): void {
  camera.fov = config.fov
  camera.aspect = config.aspect
  camera.near = config.near
  camera.far = config.far
  camera.matrixAutoUpdate = false
  camera.matrixWorld.fromArray(config.matrixWorldElements)
  camera.updateProjectionMatrix()
}
