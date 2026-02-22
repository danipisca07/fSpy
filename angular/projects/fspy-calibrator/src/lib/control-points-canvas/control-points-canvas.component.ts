import { AfterViewInit, Component, ElementRef, Injector, OnDestroy, ViewChild, effect, runInInjectionContext } from '@angular/core'
import { NgIf, NgStyle } from '@angular/common'

import Konva from 'konva'

import { CalibrationStateService } from '../calibration-state.service'
import { Palette } from '../style/palette'
import Point2D from '../solver/point-2d'
import AABB from '../solver/aabb'
import CoordinatesUtil, { ImageCoordinateFrame } from '../solver/coordinates-util'
import MathUtil from '../solver/math-util'
import AABBOps from '../solver/aabb-ops'
import { CameraParameters, SolverResult } from '../solver/solver-result'
import Vector3D from '../solver/vector-3d'
import Solver from '../solver/solver'
import { Axis, CalibrationSettingsBase, PrincipalPointMode2VP } from '../types/calibration-settings'
import { GlobalSettings, Overlay3DGuide } from '../types/global-settings'

@Component({
  selector: 'fspy-control-points-canvas',
  standalone: true,
  imports: [NgIf, NgStyle],
  templateUrl: './control-points-canvas.component.html',
  styleUrls: ['./control-points-canvas.component.css']
})
export class ControlPointsCanvasComponent implements AfterViewInit, OnDestroy {
  @ViewChild('stageContainer', { static: true })
  stageContainer!: ElementRef<HTMLDivElement>

  private stage!: Konva.Stage
  private imageLayer!: Konva.Layer
  private controlLayer!: Konva.Layer
  private konvaImage: Konva.Image | null = null

  private vp1Circles: Konva.Circle[] = []
  private vp2Circles: Konva.Circle[] = []
  private thirdVpCircles: Konva.Circle[] = []
  private vp1Lines: Konva.Line[] = []
  private vp2Lines: Konva.Line[] = []
  private thirdVpLines: Konva.Line[] = []
  private vp1ExtLines: Konva.Line[] = []
  private vp2ExtLines: Konva.Line[] = []
  private originRect!: Konva.Rect
  private principalPointCircle!: Konva.Circle
  private referenceDistanceAnchorRect!: Konva.Rect
  private referenceDistanceHandle0!: Konva.Circle
  private referenceDistanceHandle1!: Konva.Circle
  private referenceDistanceLine!: Konva.Line
  private overlayNodes: Konva.Line[] = []

  private containerWidth = 0
  private containerHeight = 0
  shiftIsDown = false
  isDragging = false
  magnifyingGlassPosition: Point2D = { x: 0, y: 0 }
  private resizeObserver!: ResizeObserver

  private keyDownHandler = (event: KeyboardEvent) => {
    if (event.key === 'Shift') {
      this.shiftIsDown = true
    }
  }

  private keyUpHandler = (event: KeyboardEvent) => {
    if (event.key === 'Shift') {
      this.shiftIsDown = false
    }
  }

  private mouseUpHandler = () => {
    this.isDragging = false
  }

  constructor(private service: CalibrationStateService, private el: ElementRef<HTMLElement>, private injector: Injector) {}

  ngAfterViewInit() {
    const host = this.el.nativeElement
    const element = this.stageContainer.nativeElement

    this.containerWidth = host.clientWidth
    this.containerHeight = host.clientHeight

    this.stage = new Konva.Stage({
      container: element,
      width: this.containerWidth,
      height: this.containerHeight
    })

    this.imageLayer = new Konva.Layer()
    this.controlLayer = new Konva.Layer()
    this.stage.add(this.imageLayer)
    this.stage.add(this.controlLayer)

    this.resizeObserver = new ResizeObserver(entries => {
      for (const entry of entries) {
        if (entry.target === host) {
          const rect = entry.contentRect
          this.containerWidth = rect.width
          this.containerHeight = rect.height
          this.stage.size({
            width: this.containerWidth,
            height: this.containerHeight
          })
          this.updateControlPoints()
        }
      }
    })
    this.resizeObserver.observe(host)

    this.createAllNodes()
    this.wireDragEvents()

    document.addEventListener('keydown', this.keyDownHandler)
    document.addEventListener('keyup', this.keyUpHandler)
    document.addEventListener('mouseup', this.mouseUpHandler)

    runInInjectionContext(this.injector, () => this.registerEffects())
  }

  ngOnDestroy() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect()
    }
    if (this.stage) {
      this.stage.destroy()
    }
    document.removeEventListener('keydown', this.keyDownHandler)
    document.removeEventListener('keyup', this.keyUpHandler)
    document.removeEventListener('mouseup', this.mouseUpHandler)
  }

  get imageUrl(): string | null {
    return this.service.imageState().url
  }

  private createAllNodes() {
    const baseSettings = this.service.calibrationSettingsBase()
    const vp1Color = Palette.colorForAxis(baseSettings.firstVanishingPointAxis)
    const vp2Color = Palette.colorForAxis(baseSettings.secondVanishingPointAxis)
    const thirdVpColor = Palette.colorForAxis(Axis.PositiveZ)

    this.vp1Circles = []
    for (let i = 0; i < 4; i++) {
      const circle = new Konva.Circle({
        radius: 5,
        stroke: vp1Color,
        fill: vp1Color,
        draggable: true
      })
      this.controlLayer.add(circle)
      this.vp1Circles.push(circle)
    }

    this.vp2Circles = []
    for (let i = 0; i < 4; i++) {
      const circle = new Konva.Circle({
        radius: 5,
        stroke: vp2Color,
        fill: vp2Color,
        draggable: true
      })
      this.controlLayer.add(circle)
      this.vp2Circles.push(circle)
    }

    this.thirdVpCircles = []
    for (let i = 0; i < 4; i++) {
      const circle = new Konva.Circle({
        radius: 5,
        stroke: thirdVpColor,
        fill: thirdVpColor,
        draggable: true
      })
      this.controlLayer.add(circle)
      this.thirdVpCircles.push(circle)
    }

    this.vp1Lines = []
    this.vp2Lines = []
    this.thirdVpLines = []
    for (let i = 0; i < 2; i++) {
      const line1 = new Konva.Line({
        strokeWidth: 1,
        stroke: vp1Color
      })
      const line2 = new Konva.Line({
        strokeWidth: 1,
        stroke: vp2Color
      })
      const line3 = new Konva.Line({
        strokeWidth: 1,
        stroke: thirdVpColor
      })
      this.controlLayer.add(line1)
      this.controlLayer.add(line2)
      this.controlLayer.add(line3)
      this.vp1Lines.push(line1)
      this.vp2Lines.push(line2)
      this.thirdVpLines.push(line3)
    }

    this.vp1ExtLines = []
    this.vp2ExtLines = []
    for (let i = 0; i < 2; i++) {
      const line1 = new Konva.Line({
        strokeWidth: 1,
        stroke: vp1Color,
        dash: [4, 4],
        opacity: 0.5
      })
      const line2 = new Konva.Line({
        strokeWidth: 1,
        stroke: vp2Color,
        dash: [4, 4],
        opacity: 0.5
      })
      this.controlLayer.add(line1)
      this.controlLayer.add(line2)
      this.vp1ExtLines.push(line1)
      this.vp2ExtLines.push(line2)
    }

    this.originRect = new Konva.Rect({
      width: 10,
      height: 10,
      fill: Palette.white,
      offsetX: 5,
      offsetY: 5,
      draggable: true
    })
    this.controlLayer.add(this.originRect)

    this.principalPointCircle = new Konva.Circle({
      radius: 5,
      fill: Palette.principalPointColor,
      draggable: true
    })
    this.controlLayer.add(this.principalPointCircle)

    this.referenceDistanceAnchorRect = new Konva.Rect({
      width: 10,
      height: 10,
      fill: Palette.referenceDistanceControlColor,
      offsetX: 5,
      offsetY: 5,
      draggable: true
    })
    this.controlLayer.add(this.referenceDistanceAnchorRect)

    this.referenceDistanceHandle0 = new Konva.Circle({
      radius: 5,
      fill: Palette.referenceDistanceControlColor,
      stroke: Palette.referenceDistanceControlColor,
      draggable: true
    })
    this.controlLayer.add(this.referenceDistanceHandle0)

    this.referenceDistanceHandle1 = new Konva.Circle({
      radius: 5,
      fill: Palette.referenceDistanceControlColor,
      stroke: Palette.referenceDistanceControlColor,
      draggable: true
    })
    this.controlLayer.add(this.referenceDistanceHandle1)

    this.referenceDistanceLine = new Konva.Line({
      strokeWidth: 1,
      stroke: Palette.referenceDistanceControlColor
    })
    this.controlLayer.add(this.referenceDistanceLine)
  }

  private wireDragEvents() {
    this.vp1Circles.forEach((circle, index) => {
      const segmentIndex = Math.floor(index / 2)
      const pointIndex = index % 2
      circle.on('dragmove', () => {
        this.isDragging = true
        const relPos = this.abs2RelPoint({ x: circle.x(), y: circle.y() })
        this.service.setFirstVanishingPointControlPoint(segmentIndex, pointIndex, relPos)
        this.magnifyingGlassPosition = this.clampedAbsPoint({ x: circle.x(), y: circle.y() })
      })
      circle.on('dragend', () => {
        this.isDragging = false
      })
    })

    this.vp2Circles.forEach((circle, index) => {
      const segmentIndex = Math.floor(index / 2)
      const pointIndex = index % 2
      circle.on('dragmove', () => {
        this.isDragging = true
        const settings2VP = this.service.calibrationSettings2VP()
        if (!settings2VP.quadModeEnabled) {
          const relPos = this.abs2RelPoint({ x: circle.x(), y: circle.y() })
          this.service.setSecondVanishingPointControlPoint(segmentIndex, pointIndex, relPos)
        }
        this.magnifyingGlassPosition = this.clampedAbsPoint({ x: circle.x(), y: circle.y() })
      })
      circle.on('dragend', () => {
        this.isDragging = false
      })
    })

    this.thirdVpCircles.forEach((circle, index) => {
      const segmentIndex = Math.floor(index / 2)
      const pointIndex = index % 2
      circle.on('dragmove', () => {
        this.isDragging = true
        const relPos = this.abs2RelPoint({ x: circle.x(), y: circle.y() })
        this.service.setThirdVanishingPointControlPoint(segmentIndex, pointIndex, relPos)
        this.magnifyingGlassPosition = this.clampedAbsPoint({ x: circle.x(), y: circle.y() })
      })
      circle.on('dragend', () => {
        this.isDragging = false
      })
    })

    this.originRect.on('dragmove', () => {
      this.isDragging = true
      const relPos = this.abs2RelPoint({ x: this.originRect.x(), y: this.originRect.y() })
      this.service.setOrigin(relPos)
      this.magnifyingGlassPosition = this.clampedAbsPoint({ x: this.originRect.x(), y: this.originRect.y() })
    })
    this.originRect.on('dragend', () => {
      this.isDragging = false
    })

    this.principalPointCircle.on('dragmove', () => {
      this.isDragging = true
      const relPos = this.abs2RelPoint({ x: this.principalPointCircle.x(), y: this.principalPointCircle.y() })
      this.service.setPrincipalPoint(relPos)
      this.magnifyingGlassPosition = this.clampedAbsPoint({ x: this.principalPointCircle.x(), y: this.principalPointCircle.y() })
    })
    this.principalPointCircle.on('dragend', () => {
      this.isDragging = false
    })

    this.referenceDistanceAnchorRect.on('dragmove', () => {
      this.isDragging = true
      const relPos = this.abs2RelPoint({ x: this.referenceDistanceAnchorRect.x(), y: this.referenceDistanceAnchorRect.y() })
      this.service.setReferenceDistanceAnchor(relPos)
      this.magnifyingGlassPosition = this.clampedAbsPoint({
        x: this.referenceDistanceAnchorRect.x(),
        y: this.referenceDistanceAnchorRect.y()
      })
    })
    this.referenceDistanceAnchorRect.on('dragend', () => {
      this.isDragging = false
    })

    this.referenceDistanceHandle0.on('dragmove', () => {
      this.isDragging = true
      const baseState = this.service.controlPointsStateBase()
      const settingsBase = this.service.calibrationSettingsBase()
      const solverResult = this.service.solverResult()
      const imageState = this.service.imageState()

      if (settingsBase.referenceDistanceAxis === null || !solverResult.cameraParameters) {
        return
      }

      const vpIndex = Solver.vanishingPointIndexForAxis(
        settingsBase.referenceDistanceAxis,
        solverResult.cameraParameters.vanishingPointAxes
      )
      const vpRel = CoordinatesUtil.convert(
        solverResult.cameraParameters.vanishingPoints[vpIndex],
        ImageCoordinateFrame.ImagePlane,
        ImageCoordinateFrame.Relative,
        imageState.width!,
        imageState.height!
      )
      const anchorToVpDir = MathUtil.normalized(MathUtil.difference(vpRel, baseState.referenceDistanceAnchor))
      const handleRelPos = this.abs2RelPoint({ x: this.referenceDistanceHandle0.x(), y: this.referenceDistanceHandle0.y() })
      const offset = MathUtil.dot(MathUtil.difference(handleRelPos, baseState.referenceDistanceAnchor), anchorToVpDir)
      this.service.setReferenceDistanceHandle(0, offset)
      this.magnifyingGlassPosition = this.clampedAbsPoint({
        x: this.referenceDistanceHandle0.x(),
        y: this.referenceDistanceHandle0.y()
      })
    })
    this.referenceDistanceHandle0.on('dragend', () => {
      this.isDragging = false
    })

    this.referenceDistanceHandle1.on('dragmove', () => {
      this.isDragging = true
      const baseState = this.service.controlPointsStateBase()
      const settingsBase = this.service.calibrationSettingsBase()
      const solverResult = this.service.solverResult()
      const imageState = this.service.imageState()

      if (settingsBase.referenceDistanceAxis === null || !solverResult.cameraParameters) {
        return
      }

      const vpIndex = Solver.vanishingPointIndexForAxis(
        settingsBase.referenceDistanceAxis,
        solverResult.cameraParameters.vanishingPointAxes
      )
      const vpRel = CoordinatesUtil.convert(
        solverResult.cameraParameters.vanishingPoints[vpIndex],
        ImageCoordinateFrame.ImagePlane,
        ImageCoordinateFrame.Relative,
        imageState.width!,
        imageState.height!
      )
      const anchorToVpDir = MathUtil.normalized(MathUtil.difference(vpRel, baseState.referenceDistanceAnchor))
      const handleRelPos = this.abs2RelPoint({ x: this.referenceDistanceHandle1.x(), y: this.referenceDistanceHandle1.y() })
      const offset = MathUtil.dot(MathUtil.difference(handleRelPos, baseState.referenceDistanceAnchor), anchorToVpDir)
      this.service.setReferenceDistanceHandle(1, offset)
      this.magnifyingGlassPosition = this.clampedAbsPoint({
        x: this.referenceDistanceHandle1.x(),
        y: this.referenceDistanceHandle1.y()
      })
    })
    this.referenceDistanceHandle1.on('dragend', () => {
      this.isDragging = false
    })
  }

  private registerEffects() {
    effect(() => {
      const imgState = this.service.imageState()
      if (!imgState.url) {
        this.imageLayer.destroyChildren()
        this.konvaImage = null
        this.imageLayer.batchDraw()
        return
      }
      const img = new Image()
      img.onload = () => {
        if (this.konvaImage) {
          this.konvaImage.destroy()
          this.konvaImage = null
        }
        const aabb = this.imageAbsoluteAABB()
        if (!aabb) {
          return
        }
        this.konvaImage = new Konva.Image({
          image: img,
          x: aabb.xMin,
          y: aabb.yMin,
          width: AABBOps.width(aabb),
          height: AABBOps.height(aabb),
          opacity: this.service.globalSettings().imageOpacity
        })
        this.imageLayer.destroyChildren()
        this.imageLayer.add(this.konvaImage)
        this.imageLayer.batchDraw()
        this.updateControlPoints()
      }
      img.src = imgState.url
    })

    effect(() => {
      this.service.controlPointsStateBase()
      this.service.controlPointsState2VP()
      this.service.calibrationSettings2VP()
      this.service.calibrationSettingsBase()
      this.service.solverResult()
      this.updateControlPoints()
    })

    effect(() => {
      const solverResult = this.service.solverResult()
      const globalSettings = this.service.globalSettings()
      const calibrationSettingsBase = this.service.calibrationSettingsBase()
      this.updateOverlay(solverResult, globalSettings, calibrationSettingsBase)
    })

    effect(() => {
      const opacity = this.service.globalSettings().imageOpacity
      if (this.konvaImage) {
        this.konvaImage.opacity(opacity)
        this.imageLayer.batchDraw()
      }
    })
  }

  private updateControlPoints() {
    const aabb = this.imageAbsoluteAABB()
    if (!aabb) {
      return
    }

    const baseState = this.service.controlPointsStateBase()
    const state2VP = this.service.controlPointsState2VP()
    const settingsBase = this.service.calibrationSettingsBase()
    const settings2VP = this.service.calibrationSettings2VP()
    const solverResult = this.service.solverResult()
    const imageState = this.service.imageState()

    const vp1Segments = baseState.firstVanishingPoint.lineSegments
    for (let s = 0; s < 2; s++) {
      for (let p = 0; p < 2; p++) {
        const rel = vp1Segments[s][p]
        const abs = this.rel2AbsPoint(rel)
        const circle = this.vp1Circles[s * 2 + p]
        circle.position(abs)
      }
      const p0 = this.rel2AbsPoint(vp1Segments[s][0])
      const p1 = this.rel2AbsPoint(vp1Segments[s][1])
      this.vp1Lines[s].points([p0.x, p0.y, p1.x, p1.y])
      const mid: Point2D = { x: 0.5 * (p0.x + p1.x), y: 0.5 * (p0.y + p1.y) }
      const vp = this.vanishingPointAbs(0, solverResult)
      if (vp) {
        this.vp1ExtLines[s].visible(true)
        this.vp1ExtLines[s].points([mid.x, mid.y, vp.x, vp.y])
      } else {
        this.vp1ExtLines[s].visible(false)
      }
    }

    let vp2Control = state2VP.secondVanishingPoint
    const quadModeEnabled = settings2VP.quadModeEnabled
    if (quadModeEnabled) {
      vp2Control = {
        lineSegments: [
          [vp1Segments[0][0], vp1Segments[1][0]],
          [vp1Segments[0][1], vp1Segments[1][1]]
        ]
      }
    }

    for (let s = 0; s < 2; s++) {
      for (let p = 0; p < 2; p++) {
        const circle = this.vp2Circles[s * 2 + p]
        if (quadModeEnabled) {
          circle.visible(false)
        } else {
          const rel = vp2Control.lineSegments[s][p]
          const abs = this.rel2AbsPoint(rel)
          circle.position(abs)
          circle.visible(true)
        }
      }
      const p0 = this.rel2AbsPoint(vp2Control.lineSegments[s][0])
      const p1 = this.rel2AbsPoint(vp2Control.lineSegments[s][1])
      const line = this.vp2Lines[s]
      if (quadModeEnabled) {
        line.visible(false)
      } else {
        line.visible(true)
        line.points([p0.x, p0.y, p1.x, p1.y])
      }
      const mid: Point2D = { x: 0.5 * (p0.x + p1.x), y: 0.5 * (p0.y + p1.y) }
      const vp = this.vanishingPointAbs(1, solverResult)
      if (vp && !quadModeEnabled) {
        this.vp2ExtLines[s].visible(true)
        this.vp2ExtLines[s].points([mid.x, mid.y, vp.x, vp.y])
      } else {
        this.vp2ExtLines[s].visible(false)
      }
    }

    const thirdVpMode = settings2VP.principalPointMode === PrincipalPointMode2VP.FromThirdVanishingPoint
    const thirdVpSegments = state2VP.thirdVanishingPoint.lineSegments
    for (let s = 0; s < 2; s++) {
      for (let p = 0; p < 2; p++) {
        const circle = this.thirdVpCircles[s * 2 + p]
        if (!thirdVpMode) {
          circle.visible(false)
        } else {
          const rel = thirdVpSegments[s][p]
          const abs = this.rel2AbsPoint(rel)
          circle.position(abs)
          circle.visible(true)
        }
      }
      const p0 = this.rel2AbsPoint(thirdVpSegments[s][0])
      const p1 = this.rel2AbsPoint(thirdVpSegments[s][1])
      const line = this.thirdVpLines[s]
      if (!thirdVpMode) {
        line.visible(false)
      } else {
        line.visible(true)
        line.points([p0.x, p0.y, p1.x, p1.y])
      }
    }

    const originAbs = this.rel2AbsPoint(baseState.origin)
    this.originRect.position(originAbs)

    if (settings2VP.principalPointMode === PrincipalPointMode2VP.Manual) {
      const principalAbs = this.rel2AbsPoint(baseState.principalPoint)
      this.principalPointCircle.visible(true)
      this.principalPointCircle.position(principalAbs)
    } else {
      this.principalPointCircle.visible(false)
    }

    const vp1ColorUpdated = Palette.colorForAxis(settingsBase.firstVanishingPointAxis)
    const vp2ColorUpdated = Palette.colorForAxis(settingsBase.secondVanishingPointAxis)
    const thirdVpColorUpdated = Palette.colorForAxis(Axis.PositiveZ)

    this.vp1Circles.forEach(circle => {
      circle.fill(vp1ColorUpdated)
      circle.stroke(vp1ColorUpdated)
    })
    this.vp1Lines.forEach(line => line.stroke(vp1ColorUpdated))
    this.vp1ExtLines.forEach(line => line.stroke(vp1ColorUpdated))

    this.vp2Circles.forEach(circle => {
      circle.fill(vp2ColorUpdated)
      circle.stroke(vp2ColorUpdated)
    })
    this.vp2Lines.forEach(line => line.stroke(vp2ColorUpdated))
    this.vp2ExtLines.forEach(line => line.stroke(vp2ColorUpdated))

    this.thirdVpCircles.forEach(circle => {
      circle.fill(thirdVpColorUpdated)
      circle.stroke(thirdVpColorUpdated)
    })
    this.thirdVpLines.forEach(line => line.stroke(thirdVpColorUpdated))

    const referenceAxis = settingsBase.referenceDistanceAxis
    const showRefDistance = referenceAxis !== null && !!solverResult.cameraParameters

    if (showRefDistance && solverResult.cameraParameters) {
      const anchorAbs = this.rel2AbsPoint(baseState.referenceDistanceAnchor)
      this.referenceDistanceAnchorRect.position(anchorAbs)
      this.referenceDistanceAnchorRect.visible(true)

      const [h0Rel, h1Rel] = Solver.referenceDistanceHandlesRelativePositions(
        baseState,
        referenceAxis!,
        solverResult.cameraParameters.vanishingPoints,
        solverResult.cameraParameters.vanishingPointAxes,
        imageState.width!,
        imageState.height!
      )

      const h0Abs = this.rel2AbsPoint(h0Rel)
      const h1Abs = this.rel2AbsPoint(h1Rel)

      this.referenceDistanceHandle0.position(h0Abs)
      this.referenceDistanceHandle0.visible(true)

      this.referenceDistanceHandle1.position(h1Abs)
      this.referenceDistanceHandle1.visible(true)

      this.referenceDistanceLine.points([h0Abs.x, h0Abs.y, h1Abs.x, h1Abs.y])
      this.referenceDistanceLine.visible(true)
    } else {
      this.referenceDistanceAnchorRect.visible(false)
      this.referenceDistanceHandle0.visible(false)
      this.referenceDistanceHandle1.visible(false)
      this.referenceDistanceLine.visible(false)
    }

    this.controlLayer.batchDraw()
  }

  private updateOverlay(solverResult: SolverResult, globalSettings: GlobalSettings, calibrationSettingsBase: CalibrationSettingsBase) {
    this.overlayNodes.forEach(node => node.destroy())
    this.overlayNodes = []

    const cameraParameters = solverResult.cameraParameters
    if (!cameraParameters) {
      this.controlLayer.batchDraw()
      return
    }

    const axes = this.renderAxes(cameraParameters, calibrationSettingsBase.referenceDistanceAxis)
    this.overlayNodes.push(...axes)

    switch (globalSettings.overlay3DGuide) {
      case Overlay3DGuide.Box:
        this.overlayNodes.push(...this.renderBox(cameraParameters))
        break
      case Overlay3DGuide.XYGridFloor:
        this.overlayNodes.push(...this.renderGridFloor(Axis.PositiveZ, cameraParameters))
        break
      case Overlay3DGuide.YZGridFloor:
        this.overlayNodes.push(...this.renderGridFloor(Axis.PositiveX, cameraParameters))
        break
      case Overlay3DGuide.ZXGridFloor:
        this.overlayNodes.push(...this.renderGridFloor(Axis.PositiveY, cameraParameters))
        break
    }

    this.overlayNodes.forEach(node => {
      this.controlLayer.add(node)
      node.moveToBottom()
    })

    this.controlLayer.batchDraw()
  }

  private imageAbsoluteAABB(): AABB | null {
    const imageState = this.service.imageState()
    const imageWidth = imageState.width
    const imageHeight = imageState.height
    const width = this.containerWidth
    const height = this.containerHeight

    if (!imageWidth || !imageHeight || !width || !height) {
      return null
    }

    if (height <= 0 || imageHeight <= 0) {
      return null
    }

    const pad = 0
    const imageAspect = imageWidth / imageHeight
    const aspect = (width - 2 * pad) / (height - 2 * pad)
    let xOffset = pad
    let yOffset = pad
    let imageScale = 1
    if (imageAspect > aspect) {
      imageScale = (width - 2 * pad) / imageWidth
      yOffset = pad + 0.5 * (height - 2 * pad - imageScale * imageHeight)
    } else {
      imageScale = (height - 2 * pad) / imageHeight
      xOffset = pad + 0.5 * (width - 2 * pad - imageScale * imageWidth)
    }

    return {
      xMin: xOffset,
      yMin: yOffset,
      xMax: xOffset + imageScale * imageWidth,
      yMax: yOffset + imageScale * imageHeight
    }
  }

  private rel2AbsPoint(point: Point2D): Point2D {
    const imageAABB = this.imageAbsoluteAABB()
    if (!imageAABB) {
      return { x: 0, y: 0 }
    }

    return {
      x: imageAABB.xMin + point.x * (imageAABB.xMax - imageAABB.xMin),
      y: imageAABB.yMin + point.y * (imageAABB.yMax - imageAABB.yMin)
    }
  }

  private clampedAbsPoint(point: Point2D): Point2D {
    const imageAABB = this.imageAbsoluteAABB()
    if (!imageAABB) {
      return { x: 0, y: 0 }
    }

    return {
      x: Math.min(Math.max(imageAABB.xMin, point.x), imageAABB.xMax),
      y: Math.min(Math.max(imageAABB.yMin, point.y), imageAABB.yMax)
    }
  }

  private abs2RelPoint(point: Point2D, clamp: boolean = true): Point2D {
    const imageAABB = this.imageAbsoluteAABB()
    if (!imageAABB) {
      return { x: 0, y: 0 }
    }

    const relativePosition = {
      x: (point.x - imageAABB.xMin) / (imageAABB.xMax - imageAABB.xMin),
      y: (point.y - imageAABB.yMin) / (imageAABB.yMax - imageAABB.yMin)
    }

    if (clamp) {
      relativePosition.x = Math.min(1, Math.max(0, relativePosition.x))
      relativePosition.y = Math.min(1, Math.max(0, relativePosition.y))
    }

    return relativePosition
  }

  private imagePlane2Abs(point: Point2D): Point2D {
    const imageState = this.service.imageState()
    const imageWidth = imageState.width
    const imageHeight = imageState.height
    if (!imageWidth || !imageHeight) {
      return { x: 0, y: 0 }
    }
    const relativePos = CoordinatesUtil.convert(
      point,
      ImageCoordinateFrame.ImagePlane,
      ImageCoordinateFrame.Relative,
      imageWidth,
      imageHeight
    )
    return this.rel2AbsPoint(relativePos)
  }

  private vanishingPointAbs(vanishingPointIndex: number, solverResult: SolverResult): Point2D | null {
    const cameraParameters = solverResult.cameraParameters
    const imageState = this.service.imageState()
    const imageWidth = imageState.width
    const imageHeight = imageState.height
    if (cameraParameters && imageWidth && imageHeight) {
      const imagePlanePos = cameraParameters.vanishingPoints[vanishingPointIndex]
      return this.imagePlane2Abs(imagePlanePos)
    }
    return null
  }

  private normalizationFactor(cameraParameters: CameraParameters): number {
    const viewTransform = cameraParameters.viewTransform
    const fov = cameraParameters.horizontalFieldOfView
    const translation = new Vector3D(viewTransform.matrix[0][3], viewTransform.matrix[1][3], viewTransform.matrix[2][3])
    const length = translation.length
    const s = Math.atan(0.5 * fov)
    return length * s
  }

  private renderAxes(cameraParameters: CameraParameters, referenceDistanceAxis: Axis | null): Konva.Line[] {
    const axisLength = 0.3 * this.normalizationFactor(cameraParameters)
    const lines: Konva.Line[] = []

    lines.push(
      ...this.renderAxis(
        Axis.PositiveX,
        axisLength,
        Palette.red,
        referenceDistanceAxis === Axis.PositiveX || referenceDistanceAxis === Axis.NegativeX,
        cameraParameters
      )
    )
    lines.push(
      ...this.renderAxis(
        Axis.PositiveY,
        axisLength,
        Palette.green,
        referenceDistanceAxis === Axis.PositiveY || referenceDistanceAxis === Axis.NegativeY,
        cameraParameters
      )
    )
    lines.push(
      ...this.renderAxis(
        Axis.PositiveZ,
        axisLength,
        Palette.blue,
        referenceDistanceAxis === Axis.PositiveZ || referenceDistanceAxis === Axis.NegativeZ,
        cameraParameters
      )
    )

    return lines
  }

  private renderAxis(axis: Axis, axisLength: number, color: string, arrowAndLabelOnly: boolean, cameraParameters: CameraParameters): Konva.Line[] {
    const lines: Konva.Line[] = []
    const endpoint = new Vector3D()
    const axisNormal = new Vector3D()

    switch (axis) {
      case Axis.PositiveX:
        endpoint.x = axisLength
        axisNormal.y = 1
        break
      case Axis.PositiveY:
        endpoint.y = axisLength
        axisNormal.z = 1
        break
      case Axis.PositiveZ:
        endpoint.z = axisLength
        axisNormal.y = 1
        break
      default:
        return lines
    }

    const projectedOrigin = this.project(new Vector3D(), cameraParameters)
    const axisDirection = endpoint.normalized()
    const arrowSize = 0.12 * axisLength
    const arrowWidth = 0.7

    const arrowWedgeStart = this.project(
      new Vector3D(
        endpoint.x + arrowSize * (arrowWidth * axisNormal.x - axisDirection.x),
        endpoint.y + arrowSize * (arrowWidth * axisNormal.y - axisDirection.y),
        endpoint.z + arrowSize * (arrowWidth * axisNormal.z - axisDirection.z)
      ),
      cameraParameters
    )
    const arrowWedgeEnd = this.project(
      new Vector3D(
        endpoint.x + arrowSize * (-arrowWidth * axisNormal.x - axisDirection.x),
        endpoint.y + arrowSize * (-arrowWidth * axisNormal.y - axisDirection.y),
        endpoint.z + arrowSize * (-arrowWidth * axisNormal.z - axisDirection.z)
      ),
      cameraParameters
    )

    const projectedEndpoint = this.project(endpoint, cameraParameters)

    if (!arrowAndLabelOnly) {
      const shaft = new Konva.Line({
        strokeWidth: 1,
        stroke: color,
        points: [projectedOrigin.x, projectedOrigin.y, projectedEndpoint.x, projectedEndpoint.y]
      })
      lines.push(shaft)
    }

    const arrow = new Konva.Line({
      strokeWidth: 1,
      stroke: color,
      points: [arrowWedgeStart.x, arrowWedgeStart.y, projectedEndpoint.x, projectedEndpoint.y, arrowWedgeEnd.x, arrowWedgeEnd.y]
    })
    lines.push(arrow)

    return lines
  }

  private renderBox(cameraParameters: CameraParameters): Konva.Line[] {
    const size = 0.3 * this.normalizationFactor(cameraParameters)

    const zMinFace: Vector3D[] = [
      new Vector3D(-1, -1, -1),
      new Vector3D(1, -1, -1),
      new Vector3D(1, 1, -1),
      new Vector3D(-1, 1, -1)
    ]

    const zMaxFace: Vector3D[] = [
      new Vector3D(-1, -1, 1),
      new Vector3D(1, -1, 1),
      new Vector3D(1, 1, 1),
      new Vector3D(-1, 1, 1)
    ]

    const edges: Vector3D[][] = [
      [new Vector3D(-1, -1, -1), new Vector3D(-1, -1, 1)],
      [new Vector3D(1, -1, -1), new Vector3D(1, -1, 1)],
      [new Vector3D(1, 1, -1), new Vector3D(1, 1, 1)],
      [new Vector3D(-1, 1, -1), new Vector3D(-1, 1, 1)]
    ]

    const projectedFaces: Point2D[][] = []
    for (const face of [zMinFace, zMaxFace]) {
      projectedFaces.push(face.map(vector => this.project(vector.multipliedByScalar(size), cameraParameters)))
    }

    const projectedEdges: Point2D[][] = []
    for (const edge of edges) {
      projectedEdges.push(edge.map(vector => this.project(vector.multipliedByScalar(size), cameraParameters)))
    }

    const lines: Konva.Line[] = []
    lines.push(this.createGridPolyline(projectedFaces[0], true))
    lines.push(this.createGridPolyline(projectedFaces[1], true))
    projectedEdges.forEach(edge => {
      lines.push(this.createGridPolyline(edge, false))
    })

    return lines
  }

  private renderGridFloor(normalAxis: Axis, cameraParameters: CameraParameters): Konva.Line[] {
    const cellCount = 10
    const cellSize = 0.15 * this.normalizationFactor(cameraParameters)
    const gridLines3D: [Vector3D, Vector3D][] = []
    const min = -0.5 * cellCount * cellSize
    const max = min + cellCount * cellSize

    function gridPoint(u: number, v: number): Vector3D {
      switch (normalAxis) {
        case Axis.NegativeX:
        case Axis.PositiveX:
          return new Vector3D(0, u, v)
        case Axis.NegativeY:
        case Axis.PositiveY:
          return new Vector3D(u, 0, v)
        case Axis.NegativeZ:
        case Axis.PositiveZ:
          return new Vector3D(u, v, 0)
      }
    }

    for (let i = 0; i <= cellCount; i++) {
      const linePosition = min + i * cellSize
      gridLines3D.push([
        gridPoint(min, linePosition),
        gridPoint(max, linePosition)
      ])
      gridLines3D.push([
        gridPoint(linePosition, min),
        gridPoint(linePosition, max)
      ])
    }

    const lines: Konva.Line[] = []
    for (const [start, end] of gridLines3D) {
      const p0 = this.project(start, cameraParameters)
      const p1 = this.project(end, cameraParameters)
      lines.push(this.createGridPolyline([p0, p1], false))
    }

    return lines
  }

  private createGridPolyline(points: Point2D[], isClosed: boolean): Konva.Line {
    const coords: number[] = []
    points.forEach(p => {
      coords.push(p.x, p.y)
    })
    return new Konva.Line({
      closed: isClosed,
      points: coords,
      stroke: Palette.lightGray,
      strokeWidth: 0.7,
      opacity: 0.5
    })
  }

  private project(point: Vector3D, cameraParameters: CameraParameters): Point2D {
    const aabb = this.imageAbsoluteAABB()
    const imageState = this.service.imageState()
    const imageWidth = imageState.width
    const imageHeight = imageState.height
    if (!aabb || !imageWidth || !imageHeight) {
      return { x: 0, y: 0 }
    }

    const relativePosition = CoordinatesUtil.convert(
      MathUtil.perspectiveProject(
        point,
        cameraParameters.viewTransform,
        cameraParameters.principalPoint,
        cameraParameters.horizontalFieldOfView
      ),
      ImageCoordinateFrame.ImagePlane,
      ImageCoordinateFrame.Relative,
      imageWidth,
      imageHeight
    )

    return {
      x: aabb.xMin + relativePosition.x * AABBOps.width(aabb),
      y: aabb.yMin + relativePosition.y * AABBOps.height(aabb)
    }
  }

  get magnifyingGlassVisible(): boolean {
    return this.isDragging && this.shiftIsDown && !!this.service.imageState().url
  }

  get magnifyingGlassDiameter(): number {
    return 180
  }

  get magnifyingGlassZoom(): number {
    const imageState = this.service.imageState()
    if (!imageState.width) {
      return 1
    }
    return 20 * this.magnifyingGlassDiameter / imageState.width
  }

  get magnifyingGlassOuterStyle(): { [key: string]: string } {
    const diameter = this.magnifyingGlassDiameter
    const xGlass = this.magnifyingGlassPosition.x - diameter / 2
    const yGlass = this.magnifyingGlassPosition.y - diameter / 2
    return {
      willChange: 'transform',
      width: `${diameter}px`,
      height: `${diameter}px`,
      position: 'absolute',
      overflow: 'hidden',
      border: '1px solid #202020',
      borderRadius: '50%',
      pointerEvents: 'none',
      transform: `translate(${xGlass}px, ${yGlass}px)`
    }
  }

  get magnifyingGlassInnerStyle(): { [key: string]: string } {
    const imageState = this.service.imageState()
    const diameter = this.magnifyingGlassDiameter
    const zoom = this.magnifyingGlassZoom
    const imageWidth = imageState.width
    const imageHeight = imageState.height
    const url = imageState.url
    if (!imageWidth || !imageHeight || !url) {
      return {}
    }
    const rel = this.abs2RelPoint(this.magnifyingGlassPosition, false)
    const xBg = -zoom * imageWidth * rel.x + 0.5 * diameter
    const yBg = -zoom * imageHeight * rel.y + 0.5 * diameter
    return {
      willChange: 'transform',
      backgroundColor: '#ff0000',
      backgroundRepeat: 'no-repeat',
      backgroundImage: `url(${url})`,
      backgroundSize: 'cover',
      width: `${zoom * imageWidth}px`,
      height: `${zoom * imageHeight}px`,
      transform: `translate(${xBg}px, ${yBg}px)`
    }
  }
}
