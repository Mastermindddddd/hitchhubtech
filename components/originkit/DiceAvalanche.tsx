/* eslint-disable */
// Dice Avalanche — Originkit
// HitchHub integration: bounded workload, local fonts, host status/roll hooks and no sensor permission prompts.

"use client"

import { useEffect, useRef } from "react"
import type { CSSProperties } from "react"

/**
 * DiceAvalanche: a window full of rounded dice that pour in, pile against the
 * frame's edges, tumble under the pointer and turn over when you press.
 *
 * Port of "Dice" by Luis Bizarro (https://dice.bizar.ro/, a raw WebGPU and WGSL
 * experiment). The look and the behaviour are his: names, constants and passes keep their
 * source so the two can be diffed, and the WGSL below is his except where marked.
 *
 *   assets/Geometry-tnt9Qotu.js   createSolid and the polyhedra (every die is a rounded
 *                                 mesh plus a cluster of contact spheres)
 *   assets/Settings-DqeRHFeR.js   PALETTES, PALETTE_CYCLE, and every default below
 *   assets/index-BdwxkcXr.js      Physics (GPU rigid bodies: hash grid, velocity-level
 *                                 impulse solver at 240 steps/s), the renderer (shadow
 *                                 map, quarter-res AO, MSAA with a depth prepass), the
 *                                 numeral SDF atlas, tilt, shake, press and recolor
 *
 * WebGPU is the point of the port, not a detail: the physics is compute shaders over
 * thousands of contact spheres, four substeps a frame. Where the browser has no WebGPU,
 * or only a software adapter, the Background stays showing and nothing throws.
 *
 * Where it departs from the original, because a component is not a whole window:
 * - Sizes come from a ResizeObserver on the frame, not window.innerWidth/innerHeight.
 *   Pointer events listen on the root and are read as a share of the root's rect, through
 *   the camera, so Placement and any CSS scale stay under the cursor.
 * - The original runs and draws forever. Here a pile that has calmed down eases to a stop
 *   and draws nothing (see SETTLE_*), and the loop rests off screen or in a hidden tab.
 * - The original's canvas is opaque with the Background as clear colour. Here the canvas
 *   is transparent over a CSS Background, so a failed GPU leaves the Background.
 * - A frame narrower than the reference's 3:2 shows more rows of smaller dice, where the
 *   original keeps the die size and loses columns (see measureBox).
 *
 * And where it departs to look better or run lighter, measured on an Intel UHD at 2.3 MP:
 * - Vertices: indexed buffers, one draw per kind of die, instead of pulling each triangle
 *   corner from storage. Shadow and AO draw a one-step bevel (depth 2.0 → 0.1 ms, shadow
 *   1.4 → 0.1 ms), and the scene drops to NEAR_STEPS while dice are small.
 * - Physics: contacts found on alternate steps and re-measured between (6.9 → 4.8 ms).
 * - Gloss: specular anti-aliasing, so the highlight along a bevel is one clean line rather
 *   than dashes. It is the one change to the picture.
 * - The physics rate never changes under load: it sets how low the pile settles.
 * - Catching up on late frames stops at what 30 fps needs (see Physics.update): past that
 *   it is a spiral on a throttling laptop.
 * - Dice are drawn at the true moment of the frame, not the last whole step (see publish).
 * - Frames lock to whole vsyncs at about 60 fps and widen under load (see stepLoad). The
 *   original's own check reads rAF gaps, which slow down with the GPU.
 * - The buffer stays at the screen's own pixels. Nothing resizes it during motion.
 * - Pipelines are built once; the original rebuilt them on every "Drop again".
 * - writeParams, turn and the frame uniforms no longer allocate, and the palette uploads
 *   only when it changes, not every frame.
 * - AO_WGSL knows about the lens shift Placement adds.
 *
 * At 1200×800 both have 265 dice and 9380 contact spheres. Past first contact neither
 * repeats itself: atomics fill the contact lists in a different order each run, and the
 * original differs from itself by as much as this differs from it.
 */

// ---- WebGPU surface used here. lib.dom has no types for it and one file cannot add
// @webgpu/types, so this is the whole API this component touches, and nothing wider.

type GpuDescriptor = Record<string, unknown>

interface GpuBuffer {
    size: number
    destroy(): void
    mapAsync(mode: number): Promise<void>
    getMappedRange(): ArrayBuffer
    unmap(): void
}
type GpuView = object
interface GpuTexture {
    createView(): GpuView
    destroy(): void
}
type GpuBindGroup = object
type GpuLayout = object
type GpuSampler = object
type GpuShaderModule = object
interface GpuPipeline {
    getBindGroupLayout(index: number): GpuLayout
}
interface GpuQuerySet {
    destroy(): void
}
interface GpuPass {
    setPipeline(pipeline: GpuPipeline): void
    setBindGroup(index: number, group: GpuBindGroup, offsets?: Uint32Array, start?: number, length?: number): void
    dispatchWorkgroups(count: number): void
    draw(vertices: number, instances?: number): void
    setVertexBuffer(slot: number, buffer: GpuBuffer): void
    setIndexBuffer(buffer: GpuBuffer, format: string): void
    drawIndexed(indices: number, instances: number, firstIndex: number, baseVertex: number, firstInstance: number): void
    end(): void
}
interface GpuEncoder {
    beginComputePass(descriptor?: GpuDescriptor): GpuPass
    beginRenderPass(descriptor: GpuDescriptor): GpuPass
    copyBufferToBuffer(source: GpuBuffer, sourceOffset: number, target: GpuBuffer, targetOffset: number, size: number): void
    clearBuffer(buffer: GpuBuffer): void
    resolveQuerySet(set: GpuQuerySet, first: number, count: number, target: GpuBuffer, offset: number): void
    finish(): object
}
interface GpuQueue {
    writeBuffer(buffer: GpuBuffer, offset: number, data: ArrayBuffer | ArrayBufferView, dataOffset?: number, size?: number): void
    writeTexture(destination: GpuDescriptor, data: ArrayBufferView, layout: GpuDescriptor, size: number[]): void
    submit(commands: object[]): void
    onSubmittedWorkDone(): Promise<void>
}
interface GpuDevice {
    queue: GpuQueue
    lost: Promise<unknown>
    createBuffer(descriptor: GpuDescriptor): GpuBuffer
    createQuerySet(descriptor: GpuDescriptor): GpuQuerySet
    createTexture(descriptor: GpuDescriptor): GpuTexture
    createSampler(descriptor: GpuDescriptor): GpuSampler
    createBindGroupLayout(descriptor: GpuDescriptor): GpuLayout
    createBindGroup(descriptor: GpuDescriptor): GpuBindGroup
    createPipelineLayout(descriptor: GpuDescriptor): GpuLayout
    createShaderModule(descriptor: GpuDescriptor): GpuShaderModule
    createComputePipelineAsync(descriptor: GpuDescriptor): Promise<GpuPipeline>
    createRenderPipelineAsync(descriptor: GpuDescriptor): Promise<GpuPipeline>
    createCommandEncoder(descriptor?: GpuDescriptor): GpuEncoder
    destroy(): void
    addEventListener?(type: string, listener: EventListener): void
    removeEventListener?(type: string, listener: EventListener): void
}
interface GpuAdapter {
    features: { has(name: string): boolean }
    info?: { isFallbackAdapter?: boolean }
    requestDevice(descriptor?: GpuDescriptor): Promise<GpuDevice>
}
interface GpuEntry {
    requestAdapter(options?: GpuDescriptor): Promise<GpuAdapter | null>
    getPreferredCanvasFormat(): string
}
interface GpuCanvasContext {
    configure(configuration: GpuDescriptor): void
    getCurrentTexture(): GpuTexture
    unconfigure?(): void
}

// The spec's flag values, which are fixed: the globals (GPUBufferUsage…) are absent
// wherever WebGPU is, and reading them would throw during SSR.
const BUFFER_MAP_READ = 0x1
const BUFFER_COPY_SRC = 0x4
const BUFFER_COPY_DST = 0x8
const BUFFER_INDEX = 0x10
const BUFFER_VERTEX = 0x20
const BUFFER_UNIFORM = 0x40
const BUFFER_STORAGE = 0x80
const BUFFER_QUERY_RESOLVE = 0x200
const TEXTURE_COPY_DST = 0x2
const TEXTURE_BINDING = 0x4
const TEXTURE_RENDER_ATTACHMENT = 0x10
const STAGE_VERTEX = 0x1
const STAGE_FRAGMENT = 0x2
const STAGE_COMPUTE = 0x4
const MAP_READ = 0x1

// ---- Settings.js: palettes

interface DieColor {
    body: string
    pip: string
    roughness: number
    weight: number
    metal: number
}

const die = (body: string, pip: string, roughness: number, weight = 1, metal = 0): DieColor => ({ body, metal, pip, roughness, weight })

const PALETTES = {
    primary: [die("#efe8da", "#17130f", 0.42, 3), die("#c41f2c", "#f7f2e8", 0.16, 2), die("#1c1c21", "#f3efe6", 0.28, 1.4), die("#2146b4", "#f6f3ea", 0.22, 1.2), die("#f0b22e", "#1a1510", 0.36), die("#2e8862", "#f4f0e6", 0.24), die("#121215", "#e0b25a", 0.3, 0.7, 1)],
    sorbet: [die("#f2b8c6", "#3a2a30", 0.34, 1.6), die("#f6c39f", "#3b2b22", 0.36, 1.4), die("#f3e2a0", "#3a3220", 0.38, 1.2), die("#b9e3cf", "#213a30", 0.34, 1.4), die("#b8d4f0", "#1f2c3d", 0.32, 1.4), die("#cdbdf0", "#2a2340", 0.34, 1.2), die("#f7f1e6", "#c9a050", 0.3, 0.8, 1)],
    midnight: [die("#1d2a4d", "#f1ead8", 0.2, 1.6), die("#4a2140", "#f1ead8", 0.2, 1.2), die("#1f3d30", "#e8dcc0", 0.22, 1.2), die("#5a1a1f", "#e9d7b4", 0.2, 1.2), die("#14444a", "#f1ead8", 0.22, 1), die("#e9e4da", "#1d2a4d", 0.26, 1), die("#202226", "#d6b46a", 0.24, 1, 1)],
    stone: [die("#c4704f", "#2a1a14", 0.6, 1.4), die("#9fae8f", "#23281f", 0.6, 1.4), die("#dcc9a6", "#2d261b", 0.62, 1.6), die("#5d6872", "#efe9df", 0.55, 1.2), die("#a9846a", "#241a12", 0.6, 1), die("#ece4d4", "#2a241c", 0.55, 1.4), die("#2b2a28", "#c8a868", 0.5, 0.8, 1)],
    candy: [die("#ff4f9a", "#fff6fa", 0.14, 1.4), die("#ff7a1a", "#fff7ef", 0.14, 1.2), die("#ffd93b", "#2a2205", 0.16, 1.2), die("#2f6bff", "#ffffff", 0.14, 1.2), die("#8be04e", "#12300a", 0.16, 1), die("#8b4dff", "#ffffff", 0.14, 1), die("#fbfbfb", "#ff4f9a", 0.16, 1)],
    mono: [die("#f7f7f5", "#111111", 0.3, 1.6), die("#d9d9d6", "#111111", 0.28, 1.2), die("#a3a4a6", "#111111", 0.3, 1), die("#6b6c6e", "#f5f5f3", 0.3, 1), die("#151517", "#f5f5f3", 0.22, 1.4), die("#ecebe6", "#7a7b7d", 0.5, 0.8), die("#151517", "#d4ad5c", 0.24, 0.8, 1)],
    riso: [die("#ff48b0", "#fff5ee", 0.45, 1.4), die("#0078bf", "#fff5ee", 0.45, 1.4), die("#ffe800", "#1b1b1b", 0.45, 1.2), die("#00a95c", "#fff5ee", 0.45, 1), die("#ff6c2f", "#fff5ee", 0.45, 1.2), die("#765ba7", "#fff5ee", 0.45, 1), die("#f5efe4", "#ff48b0", 0.5, 1)],
}
type PaletteName = keyof typeof PALETTES

// Settings.js PALETTE_CYCLE: the order a press walks through.
const PALETTE_CYCLE: PaletteName[] = ["candy", "riso", "sorbet", "stone", "midnight", "mono", "primary"]

// ---- Settings.js: dice

const KINDS = ["d4", "d6", "d8", "d10", "d12", "d20"] as const
type DieKind = (typeof KINDS)[number]

// settings.shapes, less the weight (a control): steps is the bevel's subdivision.
const SHAPE_FORM: Record<DieKind, { steps: number; volume: number }> = {
    d4: { steps: 6, volume: 0.5 },
    d6: { steps: 4, volume: 1 },
    d8: { steps: 4, volume: 0.8 },
    d10: { steps: 3, volume: 0.8 },
    d12: { steps: 2, volume: 0.95 },
    d20: { steps: 2, volume: 0.95 },
}
// The bevel's steps are for a die drawn large. At an ordinary size they are triangles smaller
// than the 2×2 pixels a GPU shades at a time, so below this they drop to NEAR_STEPS.
const FINE_DIE_PX = 110
const NEAR_STEPS = 2

// The reference frame: the intrinsic size. The physics box always is the frame, and
// Rows says how many dice stack up it at this shape or wider.
const REF_ASPECT = 1200 / 800
const DIE_SIZE = 1 // settings.die.size: world units are dice
const SHADOW_SIZE = 1024 // HitchHub's small embedded scene, not a full-window installation.
const PIXEL_CAP = 1.2e6

// ---- Controls' defaults

export interface DiceAvalancheShapes {
    d4?: number
    d6?: number
    d8?: number
    d10?: number
    d12?: number
    d20?: number
}

export interface DiceAvalanchePlacement {
    x?: number
    y?: number
    angle?: number
    tilt?: number
}

export interface DiceAvalanchePointer {
    reach?: number
    push?: number
    sweep?: number
}

export interface DiceAvalanchePress {
    flip?: boolean
    recolor?: boolean
    lift?: number
    tumble?: number
}

export interface DiceAvalancheAdvanced {
    depth?: number
    maximum?: number
    particle?: number
    spacing?: number
    fov?: number
    pipRadius?: number
    pipSpacing?: number
    pipDepth?: number
    numeral?: number
    numeralWeight?: number
    numeralDepth?: number
    key?: number
    ambient?: number
    bounce?: number
    wrap?: number
    azimuth?: number
    elevation?: number
    shade?: number
    specular?: number
    sheen?: number
    softness?: number
    shadow?: number
    aoRadius?: number
    aoIntensity?: number
    exposure?: number
    contrast?: number
    saturation?: number
    grain?: number
    steps?: number
    iterations?: number
    friction?: number
    linearDamping?: number
    angularDamping?: number
    maximumSpeed?: number
    walls?: number
    pusher?: number
    follow?: number
    fieldDrag?: number
    flipRate?: number
    flipMinimum?: number
    flipTilt?: number
    shake?: number
    recolorSpeed?: number
    recolorWidth?: number
    introHeight?: number
    introSpread?: number
    introFade?: number
}

export interface DiceAvalancheProps {
    /** The set the dice start in. Pressing walks on through the others. */
    palette?: PaletteName
    /** How often each kind of die turns up, relative to the others. */
    shapes?: DiceAvalancheShapes
    background?: string
    /** Typeface of the numerals. */
    font?: { fontFamily?: string; fontWeight?: number | string; fontStyle?: string }
    /** How many dice stack up the frame: this is what sets a die's size. */
    rows?: number
    /** How much of the box the dice would fill if packed, in %. */
    fill?: number
    /** Corner rounding, as a share of a die's size, in %. */
    roundness?: number
    /** How much one die's size varies from the next, in %. */
    variance?: number
    placement?: DiceAvalanchePlacement
    /** Seconds after coming into view before the dice start to pour. */
    delay?: number
    pointer?: DiceAvalanchePointer
    gravity?: number
    press?: DiceAvalanchePress
    advanced?: DiceAvalancheAdvanced
    style?: CSSProperties
    /** Host hooks do not alter the original renderer or shaders. */
    rollToken?: number
    onStatusChange?: (status: "ready" | "unavailable") => void
}

const DEFAULT_SHAPES: Required<DiceAvalancheShapes> = { d4: 1, d6: 3, d8: 1.2, d10: 1.2, d12: 1, d20: 1.4 }
const DEFAULT_PLACEMENT: Required<DiceAvalanchePlacement> = { x: 0, y: 0, angle: 0, tilt: 0 }
const DEFAULT_POINTER: Required<DiceAvalanchePointer> = { reach: 5, push: 5, sweep: 5 }
const DEFAULT_PRESS: Required<DiceAvalanchePress> = { flip: true, recolor: true, lift: 5, tumble: 5 }
const DEFAULT_FONT = { fontFamily: "Arial", variant: "Regular", fontWeight: 400 }

// Every number here is the one in Settings.js, so Advanced changes nothing out of the box.
const DEFAULT_ADVANCED: Required<DiceAvalancheAdvanced> = {
    depth: 3, // bounds.depth
    maximum: 6000, // bounds.maximum
    particle: 0.2, // physics.particle
    spacing: 0.3, // physics.spacing
    fov: 16, // camera.fov
    pipRadius: 0.068, // die.pipRadius
    pipSpacing: 0.25, // die.pipSpacing
    pipDepth: 0.55, // die.pipDepth
    numeral: 0.74, // die.numeral
    numeralWeight: 2.5, // die.numeralWeight
    numeralDepth: 0.45, // die.numeralDepth
    key: 1.9, // light.key
    ambient: 0.72, // light.ambient
    bounce: 0.35, // light.bounce
    wrap: 0.35, // light.wrap
    azimuth: -0.55, // light.azimuth
    elevation: 0.95, // light.elevation
    shade: 0.6, // light.shade
    specular: 0.7, // light.specular
    sheen: 0.35, // light.sheen
    softness: 2.5, // light.softness
    shadow: 0.75, // shadow.strength
    aoRadius: 0.7, // ao.radius
    aoIntensity: 2.6, // ao.intensity
    exposure: 1, // grade.exposure
    contrast: 1.04, // grade.contrast
    saturation: 1, // grade.saturation
    grain: 0.025, // grade.grain
    steps: 240, // physics.steps
    iterations: 4, // physics.iterations
    friction: 0.55, // physics.friction
    linearDamping: 0.15, // physics.linearDamping
    angularDamping: 0.8, // physics.angularDamping
    maximumSpeed: 40, // physics.maximumSpeed
    walls: 8, // physics.walls
    pusher: 0.55, // pointer.radius
    follow: 10, // pointer.follow
    fieldDrag: 5, // pointer.drag
    flipRate: 9, // flip.rate
    flipMinimum: 0.45, // flip.minimum
    flipTilt: 0.12, // flip.tilt
    shake: 1, // shake.strength
    recolorSpeed: 22, // recolor.speed
    recolorWidth: 3.5, // recolor.width
    introHeight: 14, // intro.height
    introSpread: 0.9, // intro.spread
    introFade: 1.6, // the .canvas opacity transition in index.css
}

// The props resolved into the site's own settings object, so the code below reads
// settings.physics.gravity exactly where the original does. Numbers without a control
// are that same file's constants.
function resolveSettings(props: DiceAvalancheProps) {
    const a = { ...DEFAULT_ADVANCED, ...props.advanced }
    const pointer = { ...DEFAULT_POINTER, ...props.pointer }
    const press = { ...DEFAULT_PRESS, ...props.press }
    const weights = { ...DEFAULT_SHAPES, ...props.shapes }
    return {
        ao: { bias: 0.03, intensity: a.aoIntensity, radius: a.aoRadius, scale: 0.25 },
        bounds: { depth: a.depth, fill: (props.fill ?? 30) / 100, maximum: a.maximum, rows: props.rows ?? 14 },
        camera: { fov: a.fov },
        die: { numeral: a.numeral, numeralDepth: a.numeralDepth, numeralWeight: a.numeralWeight, pipDepth: a.pipDepth, pipRadius: a.pipRadius, pipSpacing: a.pipSpacing, roundness: (props.roundness ?? 11) / 100, size: DIE_SIZE, variance: (props.variance ?? 18) / 100 },
        flip: { enabled: press.flip, minimum: a.flipMinimum, rate: a.flipRate, spin: press.tumble, strength: press.lift / 5, tilt: a.flipTilt },
        grade: { contrast: a.contrast, exposure: a.exposure, grain: a.grain, saturation: a.saturation },
        intro: { fade: a.introFade, height: a.introHeight, spread: a.introSpread },
        light: { ambient: a.ambient, azimuth: a.azimuth, bounce: a.bounce, elevation: a.elevation, key: a.key, shade: a.shade, sheen: a.sheen, softness: a.softness, specular: a.specular, wrap: a.wrap },
        physics: { angularDamping: a.angularDamping, bias: 0.25, friction: a.friction, gravity: ((props.gravity ?? 5) / 5) * 38, iterations: a.iterations, linearDamping: a.linearDamping, margin: 0.06, maximumSpeed: a.maximumSpeed, particle: a.particle, recover: 3, relaxation: 1, reorder: 2, spacing: a.spacing, steps: a.steps, walls: a.walls },
        placement: { ...DEFAULT_PLACEMENT, ...props.placement },
        pointer: { drag: a.fieldDrag, field: (pointer.reach / 5) * 2.6, follow: a.follow, presence: 5, push: (pointer.push / 5) * 18, radius: a.pusher, sweep: (pointer.sweep / 5) * 0.9 },
        recolor: { cycle: press.recolor, speed: a.recolorSpeed, width: a.recolorWidth },
        shadow: { bias: 0.002, strength: a.shadow },
        shake: { after: 4, lid: 6, maximum: 160, smoothing: 24, strength: a.shake },
        tilt: { smoothing: 10 },
        weights,
    }
}
type Settings = ReturnType<typeof resolveSettings>

// ---- Geometry.js

type V3 = number[]
interface Face {
    indices: number[]
    normal: V3
}
interface DieMesh {
    indices: Uint16Array
    vertices: Float32Array
}
interface Solid {
    bound: number
    inertia: number
    kind: DieKind
    mesh: DieMesh
    near: DieMesh
    coarse: DieMesh
    particles: Float32Array
    volume: number
}

const PHI = (1 + Math.sqrt(5)) / 2
const EPS = 1e-6
const D10_APEX = 1.12

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const length = (a: V3) => Math.hypot(a[0], a[1], a[2])
const normalize = (a: V3) => scale(a, 1 / (length(a) || 1))

function signs(n: number): number[][] {
    return Array.from({ length: 1 << n }, (_, mask) => Array.from({ length: n }, (__, bit) => ((mask >> bit) & 1 ? -1 : 1)))
}

function cornersOf(kind: DieKind): V3[] {
    switch (kind) {
        case "d4":
            return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]
        case "d6":
            return signs(3)
        case "d8":
            return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
        case "d10": {
            const c = Math.cos(Math.PI / 5)
            const h = (D10_APEX * (1 - c)) / (1 + c)
            return [
                [0, D10_APEX, 0],
                [0, -D10_APEX, 0],
                ...Array.from({ length: 10 }, (_, i) => {
                    const a = (i * Math.PI) / 5
                    return [Math.cos(a), i % 2 ? -h : h, Math.sin(a)]
                }),
            ]
        }
        case "d12":
            return [...signs(3), ...signs(2).flatMap(([a, b]) => [[0, a / PHI, b * PHI], [a / PHI, b * PHI, 0], [a * PHI, 0, b / PHI]])]
        case "d20":
            return signs(2).flatMap(([a, b]) => [[0, a, b * PHI], [a, b * PHI, 0], [a * PHI, 0, b]])
    }
}

function facesOf(points: V3[]): Face[] {
    const faces: Face[] = []
    for (let i = 0; i < points.length; i++)
        for (let j = i + 1; j < points.length; j++)
            for (let k = j + 1; k < points.length; k++) {
                const origin = points[i]
                const perpendicular = cross(sub(points[j], origin), sub(points[k], origin))
                if (length(perpendicular) < EPS) continue
                let normal = normalize(perpendicular)
                let heights = points.map((p) => dot(normal, sub(p, origin)))
                if (heights.every((h) => h >= -EPS)) {
                    normal = scale(normal, -1)
                    heights = heights.map((h) => -h)
                } else if (!heights.every((h) => h <= EPS)) continue
                if (faces.some((f) => dot(f.normal, normal) > 0.999999)) continue
                const onFace = points.flatMap((_, index) => (Math.abs(heights[index]) < EPS ? [index] : []))
                const center = scale(onFace.reduce<V3>((sum, index) => add(sum, points[index]), [0, 0, 0]), 1 / onFace.length)
                const u = normalize(sub(points[onFace[0]], center))
                const v = cross(normal, u)
                const angle = (index: number) => {
                    const offset = sub(points[index], center)
                    return Math.atan2(dot(offset, v), dot(offset, u))
                }
                faces.push({ indices: onFace.sort((a, b) => angle(a) - angle(b)), normal })
            }
    return faces
}

function areaOf(points: V3[], normal: V3) {
    let total: V3 = [0, 0, 0]
    points.forEach((p, i) => {
        total = add(total, cross(p, points[(i + 1) % points.length]))
    })
    return Math.abs(dot(total, normal)) / 2
}

// Opposite faces sum as on a real die. The d10 runs 0–9, the others from 1.
function labelsOf(kind: DieKind, faces: Face[]) {
    const labels: number[] = new Array(faces.length).fill(-1)
    const first = kind === "d10" ? 0 : 1
    const last = first + faces.length - 1
    const order = faces.map((f, index) => ({ index, normal: f.normal })).sort((a, b) => b.normal[1] - a.normal[1] || b.normal[0] - a.normal[0] || b.normal[2] - a.normal[2])
    let next = first
    for (const { index, normal } of order) {
        if (labels[index] >= 0) continue
        labels[index] = next
        next++
        const opposite = faces.findIndex((f) => dot(f.normal, normal) < -0.999999)
        if (opposite >= 0 && labels[opposite] < 0) labels[opposite] = first + last - (next - 1)
    }
    return labels
}

// The contact spheres: every corner, along every edge, then a grid over every face.
function sampleParticles(points: V3[], faces: Face[], spacing: number) {
    const result = [...points]
    const seen = new Set<string>()
    for (const face of faces)
        face.indices.forEach((a, i) => {
            const b = face.indices[(i + 1) % face.indices.length]
            const key = `${Math.min(a, b)}:${Math.max(a, b)}`
            if (seen.has(key)) return
            seen.add(key)
            const start = points[a]
            const end = points[b]
            const parts = Math.max(1, Math.ceil(length(sub(end, start)) / spacing))
            for (let n = 1; n < parts; n++) result.push(add(start, scale(sub(end, start), n / parts)))
        })
    for (const face of faces) {
        const corners = face.indices.map((i) => points[i])
        const center = scale(corners.reduce<V3>((sum, p) => add(sum, p), [0, 0, 0]), 1 / corners.length)
        const u = normalize(sub(corners[0], center))
        const v = cross(face.normal, u)
        const flat = corners.map((p) => [dot(sub(p, center), u), dot(sub(p, center), v)])
        const reach = Math.max(...flat.map(([x, y]) => Math.hypot(x, y)))
        const inside = (x: number, y: number) =>
            flat.every(([ax, ay], i) => {
                const [bx, by] = flat[(i + 1) % flat.length]
                const dx = bx - ax
                const dy = by - ay
                return (dx * (y - ay) - dy * (x - ax)) / Math.hypot(dx, dy) >= spacing * 0.5
            })
        let found = false
        for (let x = -reach; x <= reach; x += spacing)
            for (let y = -reach; y <= reach; y += spacing)
                if (inside(x, y)) {
                    result.push(add(center, add(scale(u, x), scale(v, y))))
                    found = true
                }
        if (!found && inside(0, 0)) result.push(center)
    }
    return result
}

const perpendicularTo = (n: V3) => normalize(cross(n, Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]))

function createSolid(kind: DieKind, { particle, roundness, steps, volume }: { particle: { radius: number; spacing: number }; roundness: number; steps: number; volume: number }): Omit<Solid, "near" | "coarse"> {
    const corners = cornersOf(kind)
    const faces = facesOf(corners)
    const rawVolume = faces.reduce((sum, f) => {
        const p = f.indices.map((i) => corners[i])
        return sum + (areaOf(p, f.normal) * dot(f.normal, p[0])) / 3
    }, 0)
    const size = Math.cbrt(volume / rawVolume)
    const inradius = Math.min(...faces.map((f) => dot(f.normal, corners[f.indices[0]]))) * size
    const bevel = Math.min(roundness, inradius * 0.8)
    const inner = corners.map((c) => scale(c, (size * (inradius - bevel)) / inradius))
    const contact = Math.min(particle.radius, inradius * 0.8)
    const hull = corners.map((c) => scale(c, (size * (inradius - contact)) / inradius))
    const labels = labelsOf(kind, faces)
    const vertices: number[] = []
    const indices: number[] = []
    const pushVertex = (position: V3, normal: V3, uv: number[], marking: number[], tangent: V3) => {
        vertices.push(...position, ...normal, ...uv, ...marking, ...tangent)
        return vertices.length / 14 - 1
    }
    const triangle = (a: number, b: number, c: number) => {
        const at = (i: number) => [vertices[i * 14], vertices[i * 14 + 1], vertices[i * 14 + 2]]
        const [p, q, r] = [at(a), at(b), at(c)]
        const facing = dot(cross(sub(q, p), sub(r, p)), add(add(p, q), r))
        if (facing >= 0) indices.push(a, b, c)
        else indices.push(a, c, b)
    }
    const rounded = (position: V3, normal: V3) => pushVertex(position, normal, [0, 0], [-1, 0, 0], perpendicularTo(normal))
    const isPips = kind === "d6"

    faces.forEach((face, faceIndex) => {
        const rim = face.indices.map((i) => add(inner[i], scale(face.normal, bevel)))
        const center = scale(rim.reduce<V3>((sum, p) => add(sum, p), [0, 0, 0]), 1 / rim.length)
        let farthest = rim[0]
        for (const p of rim) if (length(sub(p, center)) > length(sub(farthest, center)) + EPS) farthest = p
        const up = normalize(sub(farthest, center))
        const right = cross(up, face.normal)
        const apothem = Math.min(
            ...rim.map((p, i) => {
                const along = normalize(sub(rim[(i + 1) % rim.length], p))
                const toCenter = sub(center, p)
                return length(sub(toCenter, scale(along, dot(toCenter, along))))
            }),
        )
        const marking = [labels[faceIndex], apothem, isPips ? 1 : 0]
        const flat = (p: V3) => {
            const offset = sub(p, center)
            return pushVertex(p, face.normal, [dot(offset, right), dot(offset, up)], marking, right)
        }
        const hub = flat(center)
        const ring = rim.map(flat)
        ring.forEach((v, i) => triangle(hub, v, ring[(i + 1) % ring.length]))
    })

    const edges = new Map<string, { faces: number[]; points: number[] }>()
    faces.forEach((face, faceIndex) => {
        face.indices.forEach((a, i) => {
            const b = face.indices[(i + 1) % face.indices.length]
            const key = `${Math.min(a, b)}:${Math.max(a, b)}`
            const edge = edges.get(key) ?? { faces: [], points: [Math.min(a, b), Math.max(a, b)] }
            edge.faces.push(faceIndex)
            edges.set(key, edge)
        })
    })
    for (const { faces: [a, b], points } of edges.values()) {
        const from = faces[a].normal
        const to = faces[b].normal
        const strip: number[][] = []
        for (let i = 0; i <= steps; i++) {
            const normal = normalize(add(scale(from, (steps - i) / steps), scale(to, i / steps)))
            strip.push([rounded(add(inner[points[0]], scale(normal, bevel)), normal), rounded(add(inner[points[1]], scale(normal, bevel)), normal)])
        }
        for (let i = 0; i < steps; i++) {
            const [p, q] = strip[i]
            const [r, s] = strip[i + 1]
            triangle(p, q, r)
            triangle(q, s, r)
        }
    }

    inner.forEach((corner, cornerIndex) => {
        const around = faces.filter((f) => f.indices.includes(cornerIndex)).map((f) => f.normal)
        const axis = normalize(around.reduce<V3>((sum, n) => add(sum, n), [0, 0, 0]))
        const u = normalize(sub(around[0], scale(axis, dot(around[0], axis))))
        const v = cross(axis, u)
        const angle = (n: V3) => Math.atan2(dot(n, v), dot(n, u))
        around.sort((a, b) => angle(a) - angle(b))
        around.forEach((n, i) => {
            const m = around[(i + 1) % around.length]
            const patch = new Map<string, number>()
            for (let a = 0; a <= steps; a++)
                for (let b = 0; b <= steps - a; b++) {
                    const c = steps - a - b
                    const normal = normalize(add(add(scale(axis, a / steps), scale(n, b / steps)), scale(m, c / steps)))
                    patch.set(`${a}:${b}`, rounded(add(corner, scale(normal, bevel)), normal))
                }
            const at = (a: number, b: number) => patch.get(`${a}:${b}`) as number
            for (let a = 0; a < steps; a++)
                for (let b = 0; b < steps - a; b++) {
                    triangle(at(a, b), at(a + 1, b), at(a, b + 1))
                    if (a + b < steps - 1) triangle(at(a + 1, b), at(a + 1, b + 1), at(a, b + 1))
                }
        })
    })

    const sphere = Math.cbrt((3 * volume) / (4 * Math.PI))
    return {
        bound: Math.max(...inner.map(length)) + bevel,
        inertia: 0.4 * sphere * sphere,
        kind,
        mesh: { indices: new Uint16Array(indices), vertices: new Float32Array(vertices) },
        particles: new Float32Array(sampleParticles(hull, faces, particle.spacing).flat()),
        volume,
    }
}

function createSolids(settings: Settings) {
    const { die: dieSettings, physics } = settings
    return KINDS.map((kind) => {
        const shape = { particle: { radius: physics.particle, spacing: physics.spacing }, roundness: dieSettings.roundness, volume: SHAPE_FORM[kind].volume }
        const { steps } = SHAPE_FORM[kind]
        return { ...createSolid(kind, { ...shape, steps }), coarse: createSolid(kind, { ...shape, steps: 1 }).mesh, near: createSolid(kind, { ...shape, steps: Math.min(steps, NEAR_STEPS) }).mesh }
    })
}

// ---- index.js: spawning

const INTRO_TILT = 0.15
const INTRO_PITCH = 1.45

// A framerate-independent ease: index.js Q.
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)

function linearColor(hex: string) {
    const n = Number.parseInt(hex.replace("#", ""), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
        const v = c / 255
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    })
}

function mulberry(seed: number) {
    let t = seed >>> 0
    return () => {
        t = (t + 1831565813) >>> 0
        let e = t
        e = Math.imul(e ^ (e >>> 15), e | 1)
        e ^= e + Math.imul(e ^ (e >>> 7), e | 61)
        return ((e ^ (e >>> 14)) >>> 0) / 4294967296
    }
}

const spawnClearance = (size: number, tilt: number) => size * (1 + tilt * Math.sqrt(3))

function pick(weights: number[], value: number) {
    let left = value * weights.reduce((sum, w) => sum + Math.max(0, w), 0)
    for (let i = 0; i < weights.length; i++) {
        left -= Math.max(0, weights[i])
        if (left < 0) return i
    }
    return Math.max(0, weights.length - 1)
}

function randomQuaternion(random: () => number) {
    const a = random()
    const b = random() * Math.PI * 2
    const c = random() * Math.PI * 2
    const s = Math.sqrt(1 - a)
    const t = Math.sqrt(a)
    return [s * Math.sin(b), s * Math.cos(b), t * Math.sin(c), t * Math.cos(c)]
}

function multiplyQuaternion([ax, ay, az, aw]: number[], [bx, by, bz, bw]: number[]) {
    return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz]
}

function axisQuaternion(axis: number, angle: number) {
    const q = [0, 0, 0, Math.cos(angle / 2)]
    q[axis] = Math.sin(angle / 2)
    return q
}

// A die squared to a random face, then barely tilted: they fall looking like a shelf.
function spawnOrientation(random: () => number, tilt: number) {
    let q = [0, 0, 0, 1]
    for (let axis = 0; axis < 3; axis++) q = multiplyQuaternion(axisQuaternion(axis, Math.floor(random() * 4) * (Math.PI / 2)), q)
    const [x, y, z] = randomQuaternion(random)
    const norm = Math.hypot(x, y, z) || 1
    const angle = random() * tilt
    const s = Math.sin(angle / 2)
    return multiplyQuaternion([(x / norm) * s, (y / norm) * s, (z / norm) * s, Math.cos(angle / 2)], q)
}

interface Bounds {
    count: number
    depth: number
    height: number
    width: number
}

function spawnPoses(bounds: Bounds, size: number, { height, spread }: { height: number; spread: number }) {
    const random = mulberry(7)
    const pitch = size * INTRO_PITCH
    const clearance = spawnClearance(size, INTRO_TILT)
    const columns = Math.max(1, Math.floor(bounds.width / pitch))
    const layers = Math.max(1, Math.floor(bounds.depth / pitch))
    const perRow = columns * layers
    const rise = Math.max(pitch, height / Math.max(1, Math.ceil(bounds.count / perRow)))
    const poses = new Float32Array(bounds.count * 7)
    for (let i = 0; i < bounds.count; i++) {
        const row = Math.floor(i / perRow)
        const slot = i % perRow
        const column = slot % columns
        const layer = Math.floor(slot / columns)
        const cellX = bounds.width / columns
        const cellZ = bounds.depth / layers
        const jitterX = Math.max(0, cellX - clearance) * 0.5 * spread
        const jitterZ = Math.max(0, cellZ - clearance) * 0.5 * spread
        const x = (column + 0.5) * cellX - bounds.width / 2 + (random() * 2 - 1) * jitterX
        const z = (layer + 0.5) * cellZ - bounds.depth / 2 + (random() * 2 - 1) * jitterZ
        const y = bounds.height / 2 + size + row * rise + (random() * 2 - 1) * Math.max(0, rise - clearance) * 0.5 * spread
        poses.set([x, y, z, ...spawnOrientation(random, INTRO_TILT)], i * 7)
    }
    return poses
}

function mortonBits(value: number) {
    let v = value & 1023
    v = (v | (v << 16)) & 50331903
    v = (v | (v << 8)) & 50393103
    v = (v | (v << 4)) & 51130563
    v = (v | (v << 2)) & 153391689
    return v
}

function mortonOrder(data: Float32Array, stride: number, count: number) {
    const low = [Infinity, Infinity, Infinity]
    const high = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < count; i++)
        for (let axis = 0; axis < 3; axis++) {
            const v = data[i * stride + axis]
            low[axis] = Math.min(low[axis], v)
            high[axis] = Math.max(high[axis], v)
        }
    const codes = Array.from({ length: count }, (_, i) => {
        const [x, y, z] = [0, 1, 2].map((axis) => {
            const span = Math.max(high[axis] - low[axis], 1e-6)
            return Math.min(1023, Math.max(0, Math.floor(((data[i * stride + axis] - low[axis]) / span) * 1023)))
        })
        return mortonBits(x) | (mortonBits(y) << 1) | (mortonBits(z) << 2)
    })
    return Array.from({ length: count }, (_, i) => i).sort((a, b) => codes[a] - codes[b] || a - b)
}

// ---- WGSL. Copied from the site's bundle; every edit is marked where it is made.

const RENDER_WGSL = /* wgsl */ `struct Frame {
  viewProjection: mat4x4f,
  view: mat4x4f,
  lightViewProjection: mat4x4f,
  camera: vec4f,
  light: vec4f,
  pip: vec4f,
  material: vec4f,
  numeral: vec4f,
  grade: vec4f,
  lighting: vec4f,
  shadow: vec4f,
  resolution: vec4f,
  lens: vec4f,
}

@group(0) @binding(0) var<uniform> frame: Frame;


@group(1) @binding(0) var shadowMap: texture_depth_2d;
@group(1) @binding(1) var shadowSampler: sampler_comparison;
@group(1) @binding(2) var occlusionMap: texture_2d<f32>;
@group(1) @binding(3) var linearSampler: sampler;
@group(1) @binding(4) var numeralMap: texture_2d<f32>;
@group(1) @binding(5) var lowDepthMap: texture_2d<f32>;

const PI = 3.14159265;
const NUMERAL_GRID = vec2f(7.0, 3.0);
const NUMERAL_CELL = 128.0;
const NUMERAL_SPREAD = 12.0;

const SHADOW_TAPS = 8u;

// Edited, down to fsDepth: the original pulls every vertex out of storage buffers, one
// corner of every triangle at a time, padded to the largest die, in all four passes. These
// are indexed vertex buffers, one draw per kind of die, which is what makes the rest of the
// frame affordable. The data each fragment needs from its die now arrives as flat varyings
// rather than a storage read per pixel.
struct Die {
  @location(5) model0: vec4f,
  @location(6) model1: vec4f,
  @location(7) model2: vec4f,
  @location(8) model3: vec4f,
}

struct DieLook {
  @location(9) body: vec4f,
  @location(10) pip: vec4f,
  @location(11) data: vec4f,
}

struct VertexInput {
  @location(1) normal: vec3f,
  @location(2) uv: vec2f,
  @location(3) marking: vec3f,
  @location(4) tangent: vec3f,
}

struct VertexOutput {
  @builtin(position) @invariant clip: vec4f,
  @location(0) @interpolate(perspective, centroid) world: vec3f,
  @location(1) @interpolate(perspective, centroid) localNormal: vec3f,
  @location(2) @interpolate(perspective, centroid) uv: vec2f,
  @location(3) @interpolate(flat) marking: vec3f,
  @location(4) @interpolate(flat) tangent: vec3f,
  @location(5) @interpolate(flat) axisX: vec3f,
  @location(6) @interpolate(flat) axisY: vec3f,
  @location(7) @interpolate(flat) axisZ: vec3f,
  @location(8) @interpolate(flat) body: vec4f,
  @location(9) @interpolate(flat) pip: vec4f,
  @location(10) @interpolate(flat) tone: f32,
}

struct DepthOutput {
  @builtin(position) clip: vec4f,
  @location(0) @interpolate(perspective, centroid) viewNormal: vec3f,
  @location(1) @interpolate(perspective, centroid) viewDepth: f32,
}

struct PrepassOutput {
  @builtin(position) @invariant clip: vec4f,
}

fn worldOf(position: vec3f, die: Die) -> vec4f {
  return die.model0 * position.x + die.model1 * position.y + die.model2 * position.z + die.model3;
}

@vertex
fn vsPrepass(@location(0) position: vec3f, die: Die) -> PrepassOutput {
  return PrepassOutput(frame.viewProjection * worldOf(position, die));
}

@fragment
fn fsPrepass() -> @location(0) vec4f {
  return vec4f(0.0);
}

@vertex
fn vs(@location(0) position: vec3f, input: VertexInput, die: Die, look: DieLook) -> VertexOutput {
  let world = worldOf(position, die);
  let size = length(die.model0.xyz);
  var out: VertexOutput;
  out.clip = frame.viewProjection * world;
  out.world = world.xyz;
  out.localNormal = input.normal;
  out.uv = input.uv;
  out.marking = input.marking;
  out.tangent = input.tangent;
  out.axisX = die.model0.xyz / size;
  out.axisY = die.model1.xyz / size;
  out.axisZ = die.model2.xyz / size;
  out.body = look.body;
  out.pip = look.pip;
  out.tone = look.data.x;
  return out;
}

@vertex
fn vsShadow(@location(0) position: vec3f, die: Die) -> @builtin(position) vec4f {
  return frame.lightViewProjection * worldOf(position, die);
}

@vertex
fn vsDepth(@location(0) position: vec3f, @location(1) normal: vec3f, die: Die) -> DepthOutput {
  let world = worldOf(position, die);
  let view = frame.view * world;
  var out: DepthOutput;
  out.clip = frame.viewProjection * world;
  out.viewNormal = (frame.view * (die.model0 * normal.x + die.model1 * normal.y + die.model2 * normal.z)).xyz;
  out.viewDepth = -view.z;
  return out;
}

@fragment
fn fsDepth(input: DepthOutput) -> @location(0) vec4f {
  return vec4f(normalize(input.viewNormal), input.viewDepth);
}

fn nearest(best: vec3f, uv: vec2f, center: vec2f) -> vec3f {
  let offset = uv - center;
  let distance = length(offset);
  return select(best, vec3f(offset, distance), distance < best.z);
}

fn pipOffset(value: i32, uv: vec2f, spacing: f32) -> vec3f {
  var best = vec3f(0.0, 0.0, 1e3);

  if (value % 2 == 1) {
    best = nearest(best, uv, vec2f(0.0));
  }

  if (value >= 2) {
    best = nearest(best, uv, vec2f(-spacing, spacing));
    best = nearest(best, uv, vec2f(spacing, -spacing));
  }

  if (value >= 4) {
    best = nearest(best, uv, vec2f(spacing, spacing));
    best = nearest(best, uv, vec2f(-spacing, -spacing));
  }

  if (value == 6) {
    best = nearest(best, uv, vec2f(-spacing, 0.0));
    best = nearest(best, uv, vec2f(spacing, 0.0));
  }

  return best;
}

fn glyph(label: f32, offset: vec2f) -> f32 {
  let index = u32(label + 0.5);
  let cell = vec2f(f32(index % 7u), f32(index / 7u));
  let uv = (cell + 0.5 + vec2f(offset.x, -offset.y) * 0.5) / NUMERAL_GRID;
  let field = (textureSampleLevel(numeralMap, linearSampler, uv, 0.0).r - 0.5) * 2.0 * NUMERAL_SPREAD;
  return select(-NUMERAL_SPREAD, field, all(abs(offset) <= vec2f(1.0)));
}

fn shadowAt(world: vec3f, normal: vec3f, screen: vec2f) -> f32 {
  let offset = world + normal * frame.shadow.y * 6.0;
  let projected = frame.lightViewProjection * vec4f(offset, 1.0);
  let coordinates = projected.xyz / projected.w;
  let uv = coordinates.xy * vec2f(0.5, -0.5) + 0.5;
  let depth = coordinates.z - frame.shadow.y;
  let rotation = fract(52.9829189 * fract(dot(screen, vec2f(0.06711056, 0.00583715)))) * 2.0 * PI;
  let radius = frame.shadow.z * frame.shadow.x;
  var total = 0.0;

  for (var index = 0u; index < SHADOW_TAPS; index++) {
    let angle = f32(index) * 2.39996323 + rotation;
    let distance = sqrt((f32(index) + 0.5) / f32(SHADOW_TAPS)) * radius;
    let point = uv + vec2f(cos(angle), sin(angle)) * distance;
    total += textureSampleCompareLevel(shadowMap, shadowSampler, point, depth);
  }

  let inside = all(uv >= vec2f(0.0)) && all(uv <= vec2f(1.0)) && depth <= 1.0;
  return select(1.0, total / f32(SHADOW_TAPS), inside);
}

fn occlusionAt(screen: vec2f, depth: f32) -> f32 {
  let size = vec2f(textureDimensions(occlusionMap));
  let uv = screen * frame.resolution.zw;
  let blend = fract(uv * size - 0.5);
  let bilinear = vec4f((1.0 - blend.x) * blend.y, blend.x * blend.y, blend.x * (1.0 - blend.y), (1.0 - blend.x) * (1.0 - blend.y));
  let depths = textureGather(3, lowDepthMap, linearSampler, uv);
  let values = textureGather(0, occlusionMap, linearSampler, uv);
  let weights = bilinear * exp(-abs(depths - depth) * 8.0) + 1e-5;
  return dot(values, weights) / dot(weights, vec4f(1.0));
}

fn neutral(color: vec3f) -> vec3f {
  let start = 0.76;
  let lowest = min(color.r, min(color.g, color.b));
  let offset = select(0.04, lowest - 6.25 * lowest * lowest, lowest < 0.08);
  var result = color - offset;
  let peak = max(result.r, max(result.g, result.b));

  if (peak < start) {
    return result;
  }

  let range = 1.0 - start;
  let compressed = 1.0 - range * range / (peak + range - start);
  let fade = 1.0 - 1.0 / (0.15 * (peak - compressed) + 1.0);

  result *= compressed / peak;

  return mix(result, vec3f(compressed), fade);
}

fn toSrgb(color: vec3f) -> vec3f {
  return select(color * 12.92, 1.055 * pow(color, vec3f(1.0 / 2.4)) - 0.055, color > vec3f(0.0031308));
}

fn hash12(point: vec2f) -> f32 {
  var p3 = fract(vec3f(point.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

fn display(color: vec3f, screen: vec2f) -> vec3f {
  var graded = toSrgb(neutral(color * frame.grade.x));
  graded = mix(vec3f(dot(graded, vec3f(0.2126, 0.7152, 0.0722))), graded, frame.grade.z);
  graded = (graded - 0.5) * frame.grade.y + 0.5;

  let pixel = floor(screen);
  let noise = hash12(pixel + fract(frame.camera.w) * vec2f(1931.0, 2713.0));
  let fine = hash12(pixel + 71.0) - 0.5;

  return saturate(graded + (noise - 0.5) * frame.grade.w + fine / 255.0);
}

fn studio(direction: vec3f, roughness: f32) -> f32 {
  let sky = mix(0.35, 1.0, smoothstep(-0.4, 0.7, direction.y));
  let sharp = mix(60.0, 6.0, roughness);
  let key = pow(saturate(dot(direction, normalize(vec3f(-0.35, 0.75, 0.55)))), sharp) * 1.6;
  let strip = pow(saturate(dot(direction, normalize(vec3f(0.8, 0.25, 0.4)))), sharp * 1.5) * 0.9;
  let top = smoothstep(0.75, 0.98, direction.y) * 0.6;
  return sky * 0.55 + key + strip + top;
}

fn ggx(normal: vec3f, view: vec3f, light: vec3f, roughness: f32) -> f32 {
  let halfway = normalize(view + light);
  let alpha = roughness * roughness;
  let alpha2 = alpha * alpha;
  let nh = saturate(dot(normal, halfway));
  let nl = saturate(dot(normal, light));
  let nv = saturate(dot(normal, view)) + 1e-4;
  let denominator = nh * nh * (alpha2 - 1.0) + 1.0;
  let distribution = alpha2 / (PI * denominator * denominator);
  let k = alpha * 0.5;
  let visibility = 1.0 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k));
  return distribution * visibility * nl * 0.25;
}

@fragment
fn fs(input: VertexOutput) -> @location(0) vec4f {
  let surface = normalize(input.localNormal);
  let right = input.tangent;
  let up = cross(surface, right);
  let value = input.marking.x;
  let marked = select(0.0, 1.0, value >= 0.0);
  let isPips = input.marking.z > 0.5;
  let pip = pipOffset(i32(value + 0.5), input.uv, frame.pip.y);
  let radius = frame.pip.x;
  let edge = max(fwidth(pip.z) * 0.85, 1e-4);
  let well = 1.0 - smoothstep(radius - edge, radius + edge, pip.z);
  let rim = smoothstep(radius + edge * 2.0 + 0.012, radius, pip.z) * (1.0 - well);
  let slope = pip.xy / radius * frame.pip.z * well;
  let pipNormal = -(right * slope.x + up * slope.y) - (right * pip.x + up * pip.y) / max(pip.z, 1e-4) * rim * 0.35;
  let label = max(value, 0.0);
  let offset = input.uv / max(input.marking.y * frame.numeral.x, 1e-4);
  var field = -NUMERAL_SPREAD + frame.numeral.y;
  var gradient = vec2f(0.0);

  if (marked > 0.0 && !isPips && all(abs(offset) <= vec2f(1.0))) {
    let delta = 3.0 / NUMERAL_CELL;
    field = glyph(label, offset) + frame.numeral.y;
    gradient = vec2f(
      glyph(label, offset + vec2f(delta, 0.0)) - glyph(label, offset - vec2f(delta, 0.0)),
      glyph(label, offset + vec2f(0.0, delta)) - glyph(label, offset - vec2f(0.0, delta)),
    ) / 3.0;
  }

  let width = max(fwidth(field) * 0.75, 1e-3);
  let ink = smoothstep(-width, width, field);
  let wall = ink * (1.0 - smoothstep(0.0, 4.0, field));
  let numeralNormal = (right * gradient.x + up * gradient.y) * frame.numeral.z * wall;
  let painted = marked * select(ink, well, isPips);
  let localNormal = normalize(surface + marked * select(numeralNormal, pipNormal, isPips));
  let normal = normalize(input.axisX * localNormal.x + input.axisY * localNormal.y + input.axisZ * localNormal.z);
  let view = normalize(frame.camera.xyz - input.world);
  let light = frame.light.xyz;
  let tint = 1.0 + (input.tone - 0.5) * 0.08;
  let metal = input.pip.w * painted;
  let albedo = mix(input.body.rgb * tint, input.pip.rgb, painted);
  let roughness = mix(input.body.w, mix(0.45, 0.26, input.pip.w), painted);
  // Added: specular anti-aliasing (Tokuyoshi & Kaplanyan). On a bevel these gloss levels make
  // a highlight thinner than a pixel, which MSAA cannot help, so it samples as broken dashes.
  // Widening the lobe by how fast the normal turns across this pixel keeps it one clean line.
  let turnX = dpdx(normal);
  let turnY = dpdy(normal);
  let spread = min((dot(turnX, turnX) + dot(turnY, turnY)) * 0.5, 0.18);
  let glossy = sqrt(sqrt(saturate(roughness * roughness * roughness * roughness + spread)));
  let pipMatte = 1.0 - painted * 0.85 * (1.0 - input.pip.w);
  let hue = input.body.rgb / max(max(input.body.r, max(input.body.g, input.body.b)), 1e-3);
  let shade = hue * hue * frame.material.y;
  let screen = input.clip.xy;
  let occlusion = occlusionAt(screen, -(frame.view * vec4f(input.world, 1.0)).z);
  let shadow = mix(1.0, shadowAt(input.world, normal, screen), frame.lighting.w);
  let wrap = frame.material.x;
  let lambert = saturate((dot(normal, light) + wrap) / ((1.0 + wrap) * (1.0 + wrap)));
  let direct = lambert * shadow * frame.light.w;
  let hemisphere = normal.y * 0.5 + 0.5;
  let ambientTint = mix(shade, vec3f(1.0), mix(frame.lighting.y, 1.0, hemisphere));
  let ambient = ambientTint * frame.lighting.x * occlusion;
  let terminator = smoothstep(0.0, 0.6, lambert) * (1.0 - smoothstep(0.6, 1.0, lambert)) * shadow;
  let diffuse = albedo * (direct + ambient + shade * terminator * 0.12) * (1.0 - metal);
  let nv = saturate(dot(normal, view));
  let base = mix(vec3f(0.04), input.pip.rgb, metal);
  let fresnel = base + (1.0 - base) * pow(1.0 - nv, 5.0);
  let reflection = reflect(-view, normal);
  let environment = studio(reflection, glossy) * fresnel * frame.lighting.z * mix(0.35, 1.0, occlusion) * pipMatte;
  let highlight = ggx(normal, view, light, glossy) * shadow * frame.light.w * frame.lighting.z * pipMatte * mix(vec3f(1.0), input.pip.rgb, metal);
  let sheen = pow(1.0 - nv, 3.0) * frame.pip.w * occlusion * mix(vec3f(1.0), albedo, 0.5);
  let color = diffuse * (1.0 - fresnel) + environment + highlight + sheen;

  return vec4f(display(color, screen), 1.0);
}
`

const PHYSICS_WGSL = /* wgsl */ `struct Params {
  world: vec4f,
  contact: vec4f,
  motion: vec4f,
  bounds: vec4f,
  pointer: vec4f,
  pointerVelocity: vec4f,
  field: vec4f,
  gravity: vec4f,
  palette: vec4f,
  counts: vec4u,
}

struct Body {
  position: vec4f,
  orientation: vec4f,
  velocity: vec4f,
  spin: vec4f,
  info: vec4u,
  extra: vec4f,
}


struct Local {
  offset: vec3f,
  body: u32,
}

struct Particle {
  position: vec4f,
  arm: vec4f,
}

struct Contact {
  normal: vec3f,
  separation: f32,
  other: u32,
  pad0: u32,
  pad1: u32,
  pad2: u32,
}

struct Instance {
  model: mat4x4f,
  body: vec4f,
  pip: vec4f,
  data: vec4f,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var<storage, read_write> bodies: array<Body>;
@group(0) @binding(2) var<storage, read> locals: array<Local>;
@group(0) @binding(3) var<storage, read_write> particles: array<Particle>;
@group(0) @binding(4) var<storage, read_write> impulses: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> cellCounts: array<atomic<u32>>;
@group(0) @binding(6) var<storage, read_write> cellItems: array<u32>;
@group(0) @binding(7) var<storage, read_write> instances: array<Instance>;
@group(0) @binding(8) var<uniform> materials: array<vec4f, 32>;
@group(0) @binding(9) var<storage, read_write> contacts: array<Contact>;

const CELL_CAPACITY = 16u;
const CONTACT_CAPACITY = 8u;
const GROUP = 64u;
const NONE = 0xffffffffu;
const STATIC = 0xfffffffeu;
const POINTER = 0xfffffffdu;

var<workgroup> sharedLinear: array<vec4f, 64>;
var<workgroup> sharedAngular: array<vec4f, 64>;
var<workgroup> sharedBody: Body;

fn rotate(rotation: vec4f, value: vec3f) -> vec3f {
  let t = 2.0 * cross(rotation.xyz, value);
  return value + rotation.w * t + cross(rotation.xyz, t);
}

fn cellOf(position: vec3f) -> vec3i {
  return vec3i(floor(position / params.world.w));
}

fn hashCell(cell: vec3i) -> u32 {
  let x = bitcast<u32>(cell.x) * 73856093u;
  let y = bitcast<u32>(cell.y) * 19349663u;
  let z = bitcast<u32>(cell.z) * 83492791u;
  return (x ^ y ^ z) & params.counts.z;
}

fn hash11(value: u32) -> f32 {
  var state = value * 747796405u + 2891336453u;
  state = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return f32((state >> 22u) ^ state) / 4294967295.0;
}

fn previousGrid() -> u32 {
  return (params.counts.w & 1u) * (params.counts.z + 1u);
}

fn nextGrid() -> u32 {
  return (params.counts.z + 1u) - previousGrid();
}

fn ownerOf(particle: Particle) -> u32 {
  return bitcast<u32>(particle.arm.w);
}

fn place(index: u32, body: Body, grid: u32) {
  let local = locals[index];
  let arm = rotate(body.orientation, local.offset * body.position.w);
  let position = body.position.xyz + arm;

  particles[index] = Particle(vec4f(position, params.world.z * body.position.w), vec4f(arm, bitcast<f32>(local.body)));

  let bucket = hashCell(cellOf(position));
  let slot = atomicAdd(&cellCounts[grid + bucket], 1u);

  if (slot < CELL_CAPACITY) {
    cellItems[bucket * CELL_CAPACITY + slot] = index;
  }
}

fn pointAt(body: Body, arm: vec3f) -> vec3f {
  return body.velocity.xyz + cross(body.spin.xyz, arm);
}

fn response(body: Body, arm: vec3f, normal: vec3f) -> f32 {
  let turn = cross(arm, normal);
  return body.velocity.w + dot(turn, turn) * body.spin.w;
}

@compute @workgroup_size(64)
fn start(@builtin(global_invocation_id) id: vec3u) {
  let index = id.x;

  if (index >= params.counts.y) {
    return;
  }

  place(index, bodies[locals[index].body], previousGrid());
}

@compute @workgroup_size(64)
fn detect(@builtin(global_invocation_id) id: vec3u) {
  let index = id.x;

  if (index >= params.counts.y) {
    return;
  }

  let current = particles[index];
  let owner = bodies[ownerOf(current)].info;
  let grid = nextGrid();
  let position = current.position.xyz;
  let radius = current.position.w;
  let margin = params.contact.w;
  let home = cellOf(position);
  let base = index * CONTACT_CAPACITY;
  var count = 0u;

  for (var z = -1; z <= 1; z++) {
    for (var y = -1; y <= 1; y++) {
      for (var x = -1; x <= 1; x++) {
        let cell = home + vec3i(x, y, z);
        let bucket = hashCell(cell);
        let items = min(atomicLoad(&cellCounts[grid + bucket]), CELL_CAPACITY);

        for (var slot = 0u; slot < items && count < CONTACT_CAPACITY; slot++) {
          let other = cellItems[bucket * CELL_CAPACITY + slot];

          if (other - owner.x < owner.y) {
            continue;
          }

          let neighbor = particles[other];
          let delta = neighbor.position.xyz - position;
          let reach = radius + neighbor.position.w;
          let distance2 = dot(delta, delta);

          if (distance2 >= (reach + margin) * (reach + margin) || distance2 < 1e-12 || any(cellOf(neighbor.position.xyz) != cell)) {
            continue;
          }

          let distance = sqrt(distance2);
          contacts[base + count] = Contact(delta / distance, distance - reach, other, 0u, 0u, 0u);
          count++;
        }
      }
    }
  }

  let bounds = params.bounds;
  let walls = array<vec4f, 6>(
    vec4f(0.0, -1.0, 0.0, position.y - bounds.y),
    vec4f(0.0, 1.0, 0.0, params.world.y - position.y),
    vec4f(1.0, 0.0, 0.0, bounds.x - position.x),
    vec4f(-1.0, 0.0, 0.0, position.x + bounds.x),
    vec4f(0.0, 0.0, 1.0, bounds.z - position.z),
    vec4f(0.0, 0.0, -1.0, position.z + bounds.z),
  );

  for (var wall = 0u; wall < 6u; wall++) {
    let separation = walls[wall].w - radius;

    if (separation < margin && count < CONTACT_CAPACITY) {
      contacts[base + count] = Contact(walls[wall].xyz, separation, STATIC, wall, 0u, 0u);
      count++;
    }
  }

  let pointer = params.pointer;
  let toward = vec3f(pointer.xy - position.xy, 0.0);
  let gap = length(toward);
  let separation = gap - pointer.z - radius;

  if (pointer.w > 0.01 && separation < margin && gap > 1e-6 && count < CONTACT_CAPACITY) {
    contacts[base + count] = Contact(toward / gap, separation, POINTER, 0u, 0u, 0u);
    count++;
  }

  if (count < CONTACT_CAPACITY) {
    contacts[base + count].other = NONE;
  }
}

// Added: the list detect made, measured again. Same pairs, new normals and gaps.
@compute @workgroup_size(64)
fn refresh(@builtin(global_invocation_id) id: vec3u) {
  let index = id.x;

  if (index >= params.counts.y) {
    return;
  }

  let current = particles[index];
  let position = current.position.xyz;
  let radius = current.position.w;
  let base = index * CONTACT_CAPACITY;
  let bounds = params.bounds;
  let pointer = params.pointer;

  for (var slot = 0u; slot < CONTACT_CAPACITY; slot++) {
    let contact = contacts[base + slot];

    if (contact.other == NONE) {
      break;
    }

    if (contact.other == STATIC) {
      let walls = array<f32, 6>(position.y - bounds.y, params.world.y - position.y, bounds.x - position.x, position.x + bounds.x, bounds.z - position.z, position.z + bounds.z);
      contacts[base + slot].separation = walls[contact.pad0] - radius;
    } else if (contact.other == POINTER) {
      let toward = vec3f(pointer.xy - position.xy, 0.0);
      let gap = length(toward);

      if (gap > 1e-6) {
        contacts[base + slot].normal = toward / gap;
        contacts[base + slot].separation = gap - pointer.z - radius;
      }
    } else {
      let neighbor = particles[contact.other];
      let delta = neighbor.position.xyz - position;
      let distance = length(delta);

      if (distance > 1e-6) {
        contacts[base + slot].normal = delta / distance;
        contacts[base + slot].separation = distance - radius - neighbor.position.w;
      }
    }
  }
}

fn solveParticle(index: u32, body: Body) -> vec4f {
  let current = particles[index];
  let arm = current.arm.xyz;
  let mine = pointAt(body, arm);
  let step = params.world.x;
  let base = index * CONTACT_CAPACITY;
  var impulse = vec3f(0.0);
  var touching = 0.0;

  for (var slot = 0u; slot < CONTACT_CAPACITY; slot++) {
    let contact = contacts[base + slot];

    if (contact.other == NONE) {
      break;
    }

    let normal = contact.normal;
    var theirs = vec3f(0.0);
    var weight = response(body, arm, normal);

    if (contact.other == POINTER) {
      theirs = vec3f(params.pointerVelocity.xy, 0.0);
    } else if (contact.other != STATIC) {
      let neighbor = particles[contact.other];
      let other = bodies[ownerOf(neighbor)];
      theirs = pointAt(other, neighbor.arm.xyz);
      weight += response(other, neighbor.arm.xyz, normal);
    }

    let relative = theirs - mine;
    let closing = -dot(relative, normal);
    let recover = min(-contact.separation * params.contact.x / step, params.contact.y);
    let limit = select(contact.separation / step, -recover, contact.separation < 0.0);
    let push = max(closing - limit, 0.0) / weight;

    if (push <= 0.0) {
      continue;
    }

    let sliding = relative + normal * closing;
    let speed = length(sliding);
    let grip = min(speed / weight, params.contact.z * push);

    impulse += -normal * push + select(vec3f(0.0), sliding / max(speed, 1e-6) * grip, speed > 1e-6);
    touching += 1.0;
  }

  return vec4f(impulse, touching);
}

@compute @workgroup_size(64)
fn solve(@builtin(global_invocation_id) id: vec3u) {
  let index = id.x;

  if (index >= params.counts.y) {
    return;
  }

  impulses[index] = solveParticle(index, bodies[ownerOf(particles[index])]);
}

@compute @workgroup_size(64)
fn apply(@builtin(workgroup_id) group: vec3u, @builtin(local_invocation_index) lane: u32) {
  let index = group.x;
  let first = bodies[index].info.x;
  let last = first + bodies[index].info.y;
  var linear = vec4f(0.0);
  var angular = vec3f(0.0);

  for (var particle = first + lane; particle < last; particle += GROUP) {
    let impulse = impulses[particle];
    linear += impulse;
    angular += cross(particles[particle].arm.xyz, impulse.xyz);
  }

  sharedLinear[lane] = linear;
  sharedAngular[lane] = vec4f(angular, 0.0);

  for (var stride = GROUP / 2u; stride > 0u; stride /= 2u) {
    workgroupBarrier();

    if (lane < stride) {
      sharedLinear[lane] += sharedLinear[lane + stride];
      sharedAngular[lane] += sharedAngular[lane + stride];
    }
  }

  if (lane == 0u) {
    let total = sharedLinear[0];

    if (total.w > 0.0) {
      var body = bodies[index];
      let scale = params.motion.w / max(1.0, total.w);
      body.velocity = vec4f(body.velocity.xyz + total.xyz * body.velocity.w * scale, body.velocity.w);
      body.spin = vec4f(body.spin.xyz + sharedAngular[0].xyz * body.spin.w * scale, body.spin.w);
      bodies[index] = body;
    }
  }
}

fn accelerate(index: u32, source: Body) -> Body {
  var body = source;
  let step = params.world.x;
  let center = body.position.xyz;
  let inverseMass = body.velocity.w;
  let inverseInertia = body.spin.w;
  var velocity = body.velocity.xyz + params.gravity.xyz * step;
  var spin = body.spin.xyz;

  let pointer = params.pointer;
  let field = params.field;
  let away = center.xy - pointer.xy;
  let distance = length(away);
  let falloff = (1.0 - smoothstep(0.0, field.x, distance)) * pointer.w * params.pointerVelocity.z;

  if (falloff > 0.0) {
    let pointerVelocity = params.pointerVelocity.xy;
    let moving = smoothstep(0.3, 4.0, length(pointerVelocity));
    let direction = away / max(distance, 1e-4);
    let sweep = (pointerVelocity * field.z - velocity.xy) * min(1.0, field.w * step) * moving;
    velocity += vec3f((sweep + direction * field.y * falloff * step) * falloff, 0.0);
  }

  if (params.gravity.w > 0.0) {
    let seed = index * 3u + params.counts.w * 7919u;
    spin += (vec3f(hash11(seed), hash11(seed + 1u), hash11(seed + 2u)) - 0.5) * params.gravity.w;
  }

  velocity /= 1.0 + params.motion.x * step;
  spin /= 1.0 + params.motion.y * step;

  let speed = length(velocity);
  velocity *= min(1.0, params.motion.z / max(speed, 1e-6));
  body.velocity = vec4f(velocity, inverseMass);
  body.spin = vec4f(spin, inverseInertia);
  return body;
}

@compute @workgroup_size(64)
fn integrate(@builtin(workgroup_id) group: vec3u, @builtin(local_invocation_index) lane: u32) {
  let index = group.x;

  if (lane == 0u) {
    var body = bodies[index];
    let step = params.world.x;
    let spin = body.spin.xyz;
    let orientation = body.orientation;
    let turn = vec4f(spin * orientation.w + cross(spin, orientation.xyz), -dot(spin, orientation.xyz)) * 0.5 * step;

    body.position = vec4f(body.position.xyz + body.velocity.xyz * step, body.position.w);
    body.orientation = normalize(orientation + turn);
    body = accelerate(index, body);
    sharedBody = body;
    bodies[index] = body;
  }

  let body = workgroupUniformLoad(&sharedBody);
  let first = body.info.x;
  let last = first + body.info.y;
  let previous = previousGrid();
  let next = nextGrid();

  for (var particle = first + lane; particle < last; particle += GROUP) {
    atomicStore(&cellCounts[previous + hashCell(cellOf(particles[particle].position.xyz))], 0u);
    place(particle, body, next);
  }
}

@compute @workgroup_size(64)
fn publish(@builtin(global_invocation_id) id: vec3u) {
  let index = id.x;

  if (index >= params.counts.x) {
    return;
  }

  let body = bodies[index];
  let size = body.position.w;
  // Added: 240 steps never divide a frame evenly (4.36 a frame at 55 fps), so dice would
  // jump 4 steps, then 5. Each is carried on by what is left of the frame, and moves evenly.
  let lead = params.bounds.w;
  let turning = body.spin.xyz;
  let facing = body.orientation;
  let rotation = normalize(facing + vec4f(turning * facing.w + cross(turning, facing.xyz), -dot(turning, facing.xyz)) * 0.5 * lead);
  let x = rotate(rotation, vec3f(1.0, 0.0, 0.0)) * size;
  let y = rotate(rotation, vec3f(0.0, 1.0, 0.0)) * size;
  let z = rotate(rotation, vec3f(0.0, 0.0, 1.0)) * size;
  let material = body.info.z * 2u;
  let wave = params.palette;
  let blend = smoothstep(0.0, wave.w, wave.z - length(body.position.xy - wave.xy));

  // Edited: each body keeps its slot, so kinds stay grouped (see Physics.createDice).
  instances[u32(body.extra.y)] = Instance(
    mat4x4f(vec4f(x, 0.0), vec4f(y, 0.0), vec4f(z, 0.0), vec4f(body.position.xyz + body.velocity.xyz * lead, 1.0)),
    mix(materials[material], materials[16u + material], blend),
    mix(materials[material + 1u], materials[17u + material], blend),
    vec4f(body.extra.x, f32(body.info.w), 0.0, 0.0),
  );
}
`

const REORDER_WGSL = /* wgsl */ `struct Body {
  position: vec4f,
  orientation: vec4f,
  velocity: vec4f,
  spin: vec4f,
  info: vec4u,
  extra: vec4f,
}


struct Move {
  source: u32,
  first: u32,
}

@group(0) @binding(0) var<storage, read> bodies: array<Body>;
@group(0) @binding(1) var<storage, read_write> sorted: array<Body>;
@group(0) @binding(2) var<storage, read> moves: array<Move>;

@compute @workgroup_size(64)
fn permute(@builtin(global_invocation_id) id: vec3u) {
  let index = id.x;

  if (index >= arrayLength(&moves)) {
    return;
  }

  let entry = moves[index];
  var body = bodies[entry.source];
  body.info.x = entry.first;
  sorted[index] = body;
}
`

const AO_WGSL = /* wgsl */ `struct Post {
  resolution: vec4f,
  lens: vec4f,
  ao: vec4f,
}

@group(0) @binding(0) var<uniform> post: Post;
@group(0) @binding(1) var linearSampler: sampler;

struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn vs(@builtin(vertex_index) index: u32) -> VertexOutput {
  let corner = vec2f(f32((index << 1u) & 2u), f32(index & 2u));
  var out: VertexOutput;
  out.position = vec4f(corner * 2.0 - 1.0, 0.0, 1.0);
  out.uv = vec2f(corner.x, 1.0 - corner.y);
  return out;
}


fn viewPosition(uv: vec2f, depth: f32) -> vec3f {
  let ndc = vec2f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
  // Edited: the original has no lens shift (.zw). Zero leaves it unchanged.
  return vec3f((ndc - post.lens.zw) * post.lens.xy * depth, -depth);
}



@group(0) @binding(2) var tNormalDepth: texture_2d<f32>;

const SAMPLES = 14u;
const EMPTY = 900.0;

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
  let size = vec2f(textureDimensions(tNormalDepth));
  let texel = vec2i(in.position.xy);
  let center = textureLoad(tNormalDepth, texel, 0);

  if (center.w > EMPTY) {
    return vec4f(1.0);
  }

  let normal = normalize(center.xyz);
  let position = viewPosition(in.uv, center.w);
  let noise = fract(52.9829189 * fract(dot(in.position.xy, vec2f(0.06711056, 0.00583715))));
  let helper = select(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 1.0, 0.0), abs(normal.x) > 0.9);
  let tangent = normalize(cross(helper, normal));
  let bitangent = cross(normal, tangent);
  let radius = post.ao.x;
  var occlusion = 0.0;

  for (var index = 0u; index < SAMPLES; index++) {
    let step = (f32(index) + noise) / f32(SAMPLES);
    let angle = f32(index) * 2.39996323 + noise * 6.2831853;
    let spread = sqrt(1.0 - step);
    let direction = tangent * cos(angle) * spread + bitangent * sin(angle) * spread + normal * sqrt(step);
    let scale = mix(0.15, 1.0, step * step);
    let point = position + direction * radius * scale;
    let depth = -point.z;
    let projected = point.xy / (depth * post.lens.xy) + post.lens.zw;
    let uv = vec2f(projected.x * 0.5 + 0.5, 0.5 - projected.y * 0.5);

    if (any(uv < vec2f(0.0)) || any(uv > vec2f(1.0))) {
      continue;
    }

    let scene = textureLoad(tNormalDepth, vec2i(uv * size), 0).w;
    let range = smoothstep(0.0, 1.0, radius / max(abs(center.w - scene), 1e-4));
    occlusion += select(0.0, range, scene < depth - post.ao.y);
  }

  let visibility = 1.0 - occlusion / f32(SAMPLES);
  return vec4f(pow(saturate(visibility), post.ao.z), 0.0, 0.0, 1.0);
}
`

const BLUR_WGSL = /* wgsl */ `struct Post {
  resolution: vec4f,
  lens: vec4f,
  ao: vec4f,
}

@group(0) @binding(0) var<uniform> post: Post;
@group(0) @binding(1) var linearSampler: sampler;

struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn vs(@builtin(vertex_index) index: u32) -> VertexOutput {
  let corner = vec2f(f32((index << 1u) & 2u), f32(index & 2u));
  var out: VertexOutput;
  out.position = vec4f(corner * 2.0 - 1.0, 0.0, 1.0);
  out.uv = vec2f(corner.x, 1.0 - corner.y);
  return out;
}


fn viewPosition(uv: vec2f, depth: f32) -> vec3f {
  let ndc = vec2f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
  return vec3f(ndc * post.lens.xy * depth, -depth);
}



@group(0) @binding(2) var tOcclusion: texture_2d<f32>;
@group(0) @binding(3) var tNormalDepth: texture_2d<f32>;

@fragment
fn fs(in: VertexOutput) -> @location(0) vec4f {
  let texel = vec2i(in.position.xy);
  let limit = vec2i(textureDimensions(tOcclusion)) - 1;
  let center = textureLoad(tNormalDepth, texel, 0);
  var total = 0.0;
  var weights = 0.0;

  for (var y = -2; y <= 2; y += 2) {
    for (var x = -2; x <= 2; x += 2) {
      let coordinates = clamp(texel + vec2i(x, y), vec2i(0), limit);
      let neighbor = textureLoad(tNormalDepth, coordinates, 0);
      let depthWeight = exp(-abs(neighbor.w - center.w) * 6.0);
      let normalWeight = pow(saturate(dot(neighbor.xyz, center.xyz)), 8.0);
      let weight = depthWeight * normalWeight * exp(-f32(x * x + y * y) / 6.0) + 1e-4;
      total += textureLoad(tOcclusion, coordinates, 0).r * weight;
      weights += weight;
    }
  }

  return vec4f(total / weights, 0.0, 0.0, 1.0);
}
`

// ---- index.js: Physics

const PARAM_STRIDE = 256
const MAX_SUBSTEPS = 16
const MAX_CATCH_UP = 1 / 30
const MATERIALS_NEXT = 64 // materials[]: previous palette, then the one spreading in
const OPEN = 1e6 // no lid, and "the recolor wave has passed everything"
const GROUP = 64

// A pile of these never stops by itself: the solver lets it creep, about 3 px/s for the
// median die, the same in the original, and one die can rattle on an edge forever. So
// nothing here waits for stillness. The bodies are read back (the original already did,
// every 2 s, to re-sort) and the pile counts as calm once few dice are still moving, or
// once SETTLE_AFTER has passed without input. Then damping rises until it has really
// stopped, so the motion dies away instead of being cut, and simulating and drawing end
// until something stirs it. Distance, not speed: every step hands each die g·dt that the
// solver then takes away, so a die at rest reads a speed that never reaches 0.
const READ_INTERVAL = 0.2
const SETTLE_MOVE = 0.03 // dice per read: 8 px/s at 14 rows
const SETTLE_SHARE = 0.15
const SETTLE_AFTER = 6
const SETTLE_RATE = 5
const SETTLE_DAMPING = 80

interface PhysicsPipelines {
    layout: GpuLayout
    start: GpuPipeline
    integrate: GpuPipeline
    detect: GpuPipeline
    refresh: GpuPipeline
    solve: GpuPipeline
    apply: GpuPipeline
    publish: GpuPipeline
    reorder: GpuPipeline
}

async function createPhysicsPipelines(device: GpuDevice): Promise<PhysicsPipelines> {
    const storage = { buffer: { type: "storage" }, visibility: STAGE_COMPUTE }
    const readOnly = { buffer: { type: "read-only-storage" }, visibility: STAGE_COMPUTE }
    const layout = device.createBindGroupLayout({
        entries: [
            { binding: 0, buffer: { hasDynamicOffset: true, minBindingSize: 160, type: "uniform" }, visibility: STAGE_COMPUTE },
            { binding: 1, ...storage },
            { binding: 2, ...readOnly },
            { binding: 3, ...storage },
            { binding: 4, ...storage },
            { binding: 5, ...storage },
            { binding: 6, ...storage },
            { binding: 7, ...storage },
            { binding: 8, buffer: { type: "uniform" }, visibility: STAGE_COMPUTE },
            { binding: 9, ...storage },
        ],
        label: "physics",
    })
    const module = device.createShaderModule({ code: PHYSICS_WGSL, label: "physics" })
    const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] })
    const entry = (entryPoint: string) => device.createComputePipelineAsync({ compute: { entryPoint, module }, label: `physics-${entryPoint}`, layout: pipelineLayout })
    const [start, integrate, detect, refresh, solve, apply, publish, reorder] = await Promise.all([
        entry("start"),
        entry("integrate"),
        entry("detect"),
        entry("refresh"),
        entry("solve"),
        entry("apply"),
        entry("publish"),
        device.createComputePipelineAsync({ compute: { entryPoint: "permute", module: device.createShaderModule({ code: REORDER_WGSL, label: "reorder" }) }, label: "physics-reorder", layout: "auto" }),
    ])
    return { apply, detect, integrate, layout, publish, refresh, reorder, solve, start }
}

class Physics {
    accumulator = 0
    bounds: Bounds
    count: number
    device: GpuDevice
    instanceBuffer: GpuBuffer
    kindCounts: number[] = []
    kindFirsts: number[] = []
    materials = new Float32Array(128)
    particles = 0
    presence = 0
    pusherPosition = [0, 0]
    pusherVelocity = [0, 0]
    flip = { amount: 0, isHeld: false, tilt: 0, time: 0, until: 0 }
    down = [0, -1, 0]
    hasLid = false
    shake = [0, 0]
    recolor = { radius: OPEN, x: 0, y: 0 }
    isSettled = false
    settings: Settings

    private bodyBuffer: GpuBuffer
    private buffers: GpuBuffer[] = []
    private countBuffer: GpuBuffer
    private gravity = [0, 0, 0]
    private group: GpuBindGroup
    private hash = 0
    private isStarted = false
    private needsDetect = true
    private kick = 0
    private kinds: number[] = []
    private localBuffer: GpuBuffer
    private materialBuffer: GpuBuffer
    private moveBuffer: GpuBuffer
    private offsets = new Uint32Array(1)
    private paramBuffer: GpuBuffer
    private pusherTime = 0
    private paramFloats = new Float32Array((PARAM_STRIDE * MAX_SUBSTEPS) / 4)
    private paramUints = new Uint32Array(this.paramFloats.buffer)
    private pipelines: PhysicsPipelines
    private calm = 0
    private isCalming = false
    private since = 0
    private read = { elapsed: 0, hasSnapshot: false, isCopied: false, isPending: false, sinceSort: 0 }
    private readBuffer: GpuBuffer
    private ready: { kinds: number[]; locals: Float32Array; moves: Uint32Array } | null = null
    private reorderGroup: GpuBindGroup
    private snapshot: Float32Array
    private solids: Solid[]
    private sortedBuffer: GpuBuffer
    private substep = 0
    private wallHeight: number
    private wallWidth: number
    private width: number
    private height: number

    constructor(device: GpuDevice, pipelines: PhysicsPipelines, bounds: Bounds, poses: Float32Array, solids: Solid[], settings: Settings, palette: DieColor[]) {
        this.device = device
        this.pipelines = pipelines
        this.bounds = bounds
        this.count = bounds.count
        this.solids = solids
        this.settings = settings
        this.width = this.wallWidth = bounds.width
        this.height = this.wallHeight = bounds.height
        this.snapshot = new Float32Array(bounds.count * 7)
        const { bodies, locals } = this.createDice(poses, palette)
        this.particles = locals.length / 4
        this.hash = 2 ** Math.max(12, Math.ceil(Math.log2(Math.max(1, this.particles * 2))))
        const usage = BUFFER_STORAGE | BUFFER_COPY_DST | BUFFER_COPY_SRC
        const buffer = (label: string, size: number, use = usage) => {
            const created = device.createBuffer({ label, size: Math.max(16, size), usage: use })
            this.buffers.push(created)
            return created
        }
        this.paramBuffer = buffer("physics-params", this.paramFloats.byteLength, BUFFER_UNIFORM | BUFFER_COPY_DST)
        this.materialBuffer = buffer("physics-materials", 512, BUFFER_UNIFORM | BUFFER_COPY_DST)
        this.bodyBuffer = buffer("bodies", bodies.byteLength)
        this.instanceBuffer = buffer("instances", this.count * 28 * 4, usage | BUFFER_VERTEX)
        this.localBuffer = buffer("particle-locals", locals.byteLength)
        this.sortedBuffer = buffer("bodies-sorted", bodies.byteLength)
        this.moveBuffer = buffer("body-moves", this.count * 8)
        this.readBuffer = buffer("bodies-read", bodies.byteLength, BUFFER_MAP_READ | BUFFER_COPY_DST)
        const particleBuffer = buffer("particles", this.particles * 32)
        const impulseBuffer = buffer("particle-impulses", this.particles * 16)
        const contactBuffer = buffer("contacts", this.particles * 8 * 8 * 4)
        this.countBuffer = buffer("cell-counts", this.hash * 2 * 4)
        const itemBuffer = buffer("cell-items", this.hash * 16 * 4)
        device.queue.writeBuffer(this.bodyBuffer, 0, bodies)
        device.queue.writeBuffer(this.localBuffer, 0, locals)
        this.group = device.createBindGroup({
            entries: [
                { binding: 0, resource: { buffer: this.paramBuffer, size: 160 } },
                { binding: 1, resource: { buffer: this.bodyBuffer } },
                { binding: 2, resource: { buffer: this.localBuffer } },
                { binding: 3, resource: { buffer: particleBuffer } },
                { binding: 4, resource: { buffer: impulseBuffer } },
                { binding: 5, resource: { buffer: this.countBuffer } },
                { binding: 6, resource: { buffer: itemBuffer } },
                { binding: 7, resource: { buffer: this.instanceBuffer } },
                { binding: 8, resource: { buffer: this.materialBuffer } },
                { binding: 9, resource: { buffer: contactBuffer } },
            ],
            label: "physics",
            layout: pipelines.layout,
        })
        this.reorderGroup = device.createBindGroup({
            entries: [
                { binding: 0, resource: { buffer: this.bodyBuffer } },
                { binding: 1, resource: { buffer: this.sortedBuffer } },
                { binding: 2, resource: { buffer: this.moveBuffer } },
            ],
            label: "physics-reorder",
            layout: pipelines.reorder.getBindGroupLayout(0),
        })
    }

    private buildLocals(kinds: number[]) {
        const total = kinds.reduce((sum, kind) => sum + this.solids[kind].particles.length / 3, 0)
        const data = new ArrayBuffer(total * 16)
        const floats = new Float32Array(data)
        const uints = new Uint32Array(data)
        const firsts: number[] = []
        let cursor = 0
        kinds.forEach((kind, body) => {
            const { particles } = this.solids[kind]
            const count = particles.length / 3
            firsts.push(cursor)
            for (let i = 0; i < count; i++) {
                floats.set(particles.subarray(i * 3, i * 3 + 3), (cursor + i) * 4)
                uints[(cursor + i) * 4 + 3] = body
            }
            cursor += count
        })
        return { firsts, locals: floats }
    }

    private createDice(poses: Float32Array, palette: DieColor[]) {
        const { die: dieSettings, weights } = this.settings
        const random = mulberry(19)
        const colorWeights = palette.map((color) => color.weight)
        const kindWeights = KINDS.map((kind) => weights[kind])
        const kinds = Array.from({ length: this.count }, () => pick(kindWeights, random()))
        const order = Array.from({ length: this.count }, (_, i) => i)
        for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1))
            ;[order[i], order[j]] = [order[j], order[i]]
        }
        const data = new ArrayBuffer(this.count * 24 * 4)
        const floats = new Float32Array(data)
        const uints = new Uint32Array(data)
        const { firsts, locals } = this.buildLocals(kinds)
        this.kinds = kinds
        // Each body keeps one slot in the instance buffer for life, grouped by kind, so a
        // kind is one draw however often the bodies are re-sorted.
        this.kindCounts = KINDS.map((_, kind) => kinds.filter((k) => k === kind).length)
        this.kindFirsts = this.kindCounts.map((_, kind) => this.kindCounts.slice(0, kind).reduce((sum, n) => sum + n, 0))
        const nextSlot = [...this.kindFirsts]
        for (let i = 0; i < this.count; i++) {
            const kind = kinds[i]
            const solid = this.solids[kind]
            const size = dieSettings.size * (1 + (random() * 2 - 1) * dieSettings.variance)
            const pose = order[i] * 7
            const volume = solid.volume * size ** 3
            const inertia = volume * solid.inertia * size * size
            const contacts = solid.particles.length / 3
            const at = i * 24
            floats.set([poses[pose], poses[pose + 1], poses[pose + 2], size, poses[pose + 3], poses[pose + 4], poses[pose + 5], poses[pose + 6], (random() - 0.5) * 3, -random() * 4, (random() - 0.5) * 1.5, 1 / volume, (random() - 0.5) * 14, (random() - 0.5) * 14, (random() - 0.5) * 14, 1 / inertia], at)
            uints.set([firsts[i], contacts, pick(colorWeights, random()), kind], at + 16)
            floats[at + 20] = random()
            floats[at + 21] = nextSlot[kind]++
        }
        return { bodies: floats, locals }
    }

    stir() {
        this.isSettled = false
        this.isCalming = false
        this.calm = 0
        this.since = 0
    }

    resize(width: number, height: number) {
        if (width === this.width && height === this.height) return
        this.width = width
        this.height = height
        this.stir()
    }

    press(x: number, isHeld: boolean) {
        const { flip } = this
        this.hasLid = true
        flip.isHeld = isHeld
        flip.tilt = Math.max(-1, Math.min(1, x / Math.max(this.wallWidth / 2, 0.001)))
        flip.until = flip.time + this.settings.flip.minimum
        this.stir()
    }

    release() {
        this.flip.isHeld = false
        this.stir()
    }

    lean(down: number[]) {
        this.down = down
        if (this.flip.time > this.settings.shake.after) this.hasLid = true
    }

    move(x: number, y: number) {
        const { after, lid, strength } = this.settings.shake
        this.shake[0] = -x * strength
        this.shake[1] = -y * strength
        if (this.flip.time > after && Math.hypot(this.shake[0], this.shake[1]) > lid) this.hasLid = true
    }

    private turn(dt: number, motion: number) {
        const { flip } = this
        const { rate, spin, strength, tilt } = this.settings.flip
        const gravity = this.settings.physics.gravity
        const previous = flip.amount
        const held = flip.isHeld || flip.time < flip.until ? 1 : 0
        flip.time += dt
        flip.amount += (held - flip.amount) * ease(rate, dt)
        const amount = flip.amount
        const pull = gravity * (1 - amount * (1 + strength * motion))
        this.gravity[0] = this.down[0] * pull + flip.tilt * amount * gravity * tilt + this.shake[0] * motion
        this.gravity[1] = this.down[1] * pull + this.shake[1] * motion
        this.gravity[2] = this.down[2] * pull
        this.kick = Math.abs(amount - previous) * spin * motion
    }

    private movePusher(dt: number, target: number[], isActive: boolean) {
        const { follow, presence } = this.settings.pointer
        const x = this.pusherPosition[0]
        const y = this.pusherPosition[1]
        this.presence += ((isActive ? 1 : 0) - this.presence) * ease(presence, dt)
        if (this.presence < 0.01) {
            this.pusherPosition[0] = target[0]
            this.pusherPosition[1] = target[1]
            this.pusherVelocity[0] = 0
            this.pusherVelocity[1] = 0
            return
        }
        const toward = ease(follow, dt)
        const smooth = ease(follow * 2, dt)
        const nextX = x + (target[0] - x) * toward
        const nextY = y + (target[1] - y) * toward
        this.pusherVelocity[0] += ((nextX - x) / dt - this.pusherVelocity[0]) * smooth
        this.pusherVelocity[1] += ((nextY - y) / dt - this.pusherVelocity[1]) * smooth
        this.pusherPosition[0] = nextX
        this.pusherPosition[1] = nextY
    }

    private writeParams(index: number, dt: number, motion: number) {
        const { die: dieSettings, physics, pointer, recolor } = this.settings
        const at = (index * PARAM_STRIDE) / 4
        const f = this.paramFloats
        this.turn(dt, motion)
        const walls = ease(physics.walls, dt)
        this.wallWidth += (this.width - this.wallWidth) * walls
        this.wallHeight += (this.height - this.wallHeight) * walls
        // Params.world, contact, motion, bounds, pointer, pointerVelocity, field, gravity, palette, counts
        f[at] = dt
        f[at + 1] = this.hasLid ? this.wallHeight / 2 : OPEN
        f[at + 2] = physics.particle
        f[at + 3] = physics.particle * 2 * (1 + dieSettings.variance)
        f[at + 4] = physics.bias
        f[at + 5] = physics.recover
        f[at + 6] = physics.friction
        f[at + 7] = physics.margin
        this.calm += ((this.isCalming ? 1 : 0) - this.calm) * ease(SETTLE_RATE, dt)
        const damping = 1 + this.calm * this.calm * SETTLE_DAMPING
        f[at + 8] = physics.linearDamping * damping
        f[at + 9] = physics.angularDamping * damping
        f[at + 10] = physics.maximumSpeed
        f[at + 11] = physics.relaxation
        f[at + 12] = this.wallWidth / 2
        f[at + 13] = -this.wallHeight / 2
        f[at + 14] = this.bounds.depth / 2
        f[at + 15] = 0
        f[at + 16] = this.pusherPosition[0]
        f[at + 17] = this.pusherPosition[1]
        f[at + 18] = pointer.radius * this.presence
        f[at + 19] = this.presence
        f[at + 20] = this.pusherVelocity[0]
        f[at + 21] = this.pusherVelocity[1]
        f[at + 22] = motion
        f[at + 23] = 0
        f[at + 24] = pointer.field
        f[at + 25] = pointer.push
        f[at + 26] = pointer.sweep
        f[at + 27] = pointer.drag
        f[at + 28] = this.gravity[0]
        f[at + 29] = this.gravity[1]
        f[at + 30] = this.gravity[2]
        f[at + 31] = this.kick
        f[at + 32] = this.recolor.x
        f[at + 33] = this.recolor.y
        f[at + 34] = this.recolor.radius
        f[at + 35] = recolor.width
        const u = this.paramUints
        u[at + 36] = this.count
        u[at + 37] = this.particles
        u[at + 38] = this.hash - 1
        u[at + 39] = this.substep + index
    }

    recolorFrom(x: number, y: number, palette: DieColor[]) {
        this.materials.copyWithin(0, MATERIALS_NEXT, 128)
        this.recolor.radius = 0
        this.recolor.x = x
        this.recolor.y = y
        this.writeMaterials(palette)
    }

    writeMaterials(palette: DieColor[]) {
        palette.slice(0, MATERIALS_NEXT / 8).forEach(({ body, metal, pip, roughness }, i) => {
            this.materials.set([...linearColor(body), roughness, ...linearColor(pip), metal], MATERIALS_NEXT + i * 8)
        })
        this.device.queue.writeBuffer(this.materialBuffer, 0, this.materials)
    }

    // Real time first: a late frame runs the steps it is owed, or the dice fall in slow motion.
    // The original lets that reach 16 steps, a spiral on a throttling laptop, since more steps
    // make the next frame later still. MAX_CATCH_UP stops at what 30 fps needs; only past that
    // do steps go unrun. Whatever is left of the frame is carried by `lead` (see publish).
    update(encoder: GpuEncoder, dt: number, target: number[], isActive: boolean, motion: number, timestampWrites?: GpuDescriptor) {
        const { physics, recolor } = this.settings
        const step = 1 / physics.steps
        this.accumulator = Math.min(this.accumulator + dt, Math.min(MAX_CATCH_UP, step * MAX_SUBSTEPS))
        this.recolor.radius = Math.min(this.recolor.radius + recolor.speed * dt, OPEN)
        const steps = Math.min(MAX_SUBSTEPS, Math.floor(this.accumulator / step))
        this.accumulator -= steps * step
        // The pusher stays on real time, shared over the steps, so in slow motion the dice
        // lag behind but the cursor does not.
        this.pusherTime += dt
        const pusherStep = steps > 0 ? this.pusherTime / steps : 0
        if (steps > 0) this.pusherTime = 0
        for (let i = 0; i < Math.max(1, steps); i++) {
            if (steps > 0) this.movePusher(pusherStep, target, isActive)
            this.writeParams(i, steps > 0 ? step : 0, motion)
        }
        this.paramFloats[(Math.max(0, steps - 1) * PARAM_STRIDE) / 4 + 15] = this.accumulator // bounds.w: lead
        this.device.queue.writeBuffer(this.paramBuffer, 0, this.paramFloats.buffer, 0, Math.max(1, steps) * PARAM_STRIDE)
        this.applyReorder(encoder)
        const pass = encoder.beginComputePass({ label: "physics", timestampWrites })
        const groups = (items: number) => Math.ceil(items / GROUP)
        const run = (pipeline: GpuPipeline, workgroups: number, substep: number) => {
            pass.setPipeline(pipeline)
            this.offsets[0] = substep * PARAM_STRIDE
            pass.setBindGroup(0, this.group, this.offsets, 0, 1)
            pass.dispatchWorkgroups(workgroups)
        }
        const { apply, detect, integrate, publish, refresh, solve, start } = this.pipelines
        if (!this.isStarted) {
            run(start, groups(this.particles), 0)
            this.isStarted = true
        }
        for (let i = 0; i < steps; i++) {
            run(integrate, this.count, i)
            // Finding who touches whom is two thirds of a step, and in 1/240 s the answer hardly
            // changes, so every other step keeps the list and only re-measures it.
            run(this.needsDetect ? detect : refresh, groups(this.particles), i)
            this.needsDetect = !this.needsDetect
            for (let j = 0; j < physics.iterations; j++) {
                run(solve, groups(this.particles), i)
                run(apply, this.count, i)
            }
        }
        run(publish, groups(this.count), Math.max(0, steps - 1))
        pass.end()
        this.substep += steps
        this.since += steps * step
        this.requestRead(encoder, dt)
    }

    private requestRead(encoder: GpuEncoder, dt: number) {
        const { read } = this
        read.elapsed += dt
        read.sinceSort += dt
        if (read.isPending || this.ready || read.elapsed < READ_INTERVAL) return
        read.elapsed = 0
        read.isCopied = true
        encoder.copyBufferToBuffer(this.bodyBuffer, 0, this.readBuffer, 0, this.readBuffer.size)
    }

    afterSubmit() {
        const { read } = this
        if (!read.isCopied) return
        read.isCopied = false
        read.isPending = true
        this.readBuffer
            .mapAsync(MAP_READ)
            .then(() => {
                const bodies = new Float32Array(this.readBuffer.getMappedRange())
                this.measure(bodies)
                const reorder = this.settings.physics.reorder
                if (reorder > 0 && read.sinceSort >= reorder) {
                    read.sinceSort = 0
                    this.prepareReorder(bodies)
                }
                this.readBuffer.unmap()
                read.isPending = false
            })
            .catch(() => {})
    }

    // Body: position (.xyz, size), orientation, velocity, spin, info, extra. A turn of θ
    // moves a corner 0.75θ, and θ² ≈ 8(1 − cos θ/2), so the two add up in dice².
    private measure(bodies: Float32Array) {
        const { read, snapshot } = this
        let restless = 0
        for (let i = 0; i < this.count; i++) {
            const at = i * 24
            const to = i * 7
            const dx = bodies[at] - snapshot[to]
            const dy = bodies[at + 1] - snapshot[to + 1]
            const dz = bodies[at + 2] - snapshot[to + 2]
            const turn = 1 - Math.abs(bodies[at + 4] * snapshot[to + 3] + bodies[at + 5] * snapshot[to + 4] + bodies[at + 6] * snapshot[to + 5] + bodies[at + 7] * snapshot[to + 6])
            if (dx * dx + dy * dy + dz * dz + 4.5 * turn > SETTLE_MOVE * SETTLE_MOVE) restless++
            snapshot[to] = bodies[at]
            snapshot[to + 1] = bodies[at + 1]
            snapshot[to + 2] = bodies[at + 2]
            snapshot[to + 3] = bodies[at + 4]
            snapshot[to + 4] = bodies[at + 5]
            snapshot[to + 5] = bodies[at + 6]
            snapshot[to + 6] = bodies[at + 7]
        }
        if (!read.hasSnapshot) {
            read.hasSnapshot = true
            return
        }
        if (restless < this.count * SETTLE_SHARE || this.since > SETTLE_AFTER) this.isCalming = true
        if (this.calm > 0.97) this.isSettled = true
    }

    private prepareReorder(bodies: Float32Array) {
        const order = mortonOrder(bodies, 24, this.count)
        const kinds = order.map((body) => this.kinds[body])
        const { firsts, locals } = this.buildLocals(kinds)
        const moves = new Uint32Array(this.count * 2)
        order.forEach((body, i) => {
            moves[i * 2] = body
            moves[i * 2 + 1] = firsts[i]
        })
        this.ready = { kinds, locals, moves }
    }

    private applyReorder(encoder: GpuEncoder) {
        const { ready } = this
        if (!ready) return
        this.ready = null
        this.device.queue.writeBuffer(this.moveBuffer, 0, ready.moves)
        this.device.queue.writeBuffer(this.localBuffer, 0, ready.locals)
        const pass = encoder.beginComputePass({ label: "reorder" })
        pass.setPipeline(this.pipelines.reorder)
        pass.setBindGroup(0, this.reorderGroup)
        pass.dispatchWorkgroups(Math.ceil(this.count / GROUP))
        pass.end()
        encoder.copyBufferToBuffer(this.sortedBuffer, 0, this.bodyBuffer, 0, this.bodyBuffer.size)
        encoder.clearBuffer(this.countBuffer)
        this.kinds = ready.kinds
        this.isStarted = false
        this.needsDetect = true // the contacts name particles by their old order
        this.read.hasSnapshot = false
    }

    get isBusy() {
        const { flip, recolor } = this
        const isTurned = flip.isHeld || flip.time < flip.until
        return (
            !this.isSettled ||
            (isTurned ? flip.amount < 0.995 : flip.amount > 0.005) ||
            recolor.radius < Math.hypot(this.width, this.height) + this.settings.recolor.width ||
            Math.abs(this.wallWidth - this.width) > 0.01 ||
            Math.abs(this.wallHeight - this.height) > 0.01
        )
    }

    destroy() {
        for (const buffer of this.buffers) buffer.destroy()
    }
}

// ---- index.js: numerals. Two exact distance transforms into one SDF atlas.

const FAR = 1e10
const NUMERAL_FONT = 'Arial, -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif'
const UNDERLINED = new Set([6, 9])
const ATLAS_WIDTH = 896
const ATLAS_HEIGHT = 384
const ATLAS_CELL = 128

function transformLine(line: Float64Array, size: number, output: Float64Array, hull: Int32Array, edges: Float64Array) {
    let k = 0
    hull[0] = 0
    edges[0] = -FAR
    edges[1] = FAR
    const intersect = (a: number, b: number) => (line[a] + a * a - (line[b] + b * b)) / (2 * (a - b))
    for (let q = 1; q < size; q++) {
        let s = intersect(q, hull[k])
        while (s <= edges[k]) {
            k--
            s = intersect(q, hull[k])
        }
        k++
        hull[k] = q
        edges[k] = s
        edges[k + 1] = FAR
    }
    k = 0
    for (let q = 0; q < size; q++) {
        while (edges[k + 1] < q) k++
        const p = hull[k]
        output[q] = (q - p) * (q - p) + line[p]
    }
}

function distanceField(isSeed: (index: number) => boolean, width: number, height: number) {
    const field = new Float64Array(width * height)
    const longest = Math.max(width, height)
    const line = new Float64Array(longest)
    const output = new Float64Array(longest)
    const hull = new Int32Array(longest)
    const edges = new Float64Array(longest + 1)
    for (let i = 0; i < field.length; i++) field[i] = isSeed(i) ? 0 : FAR
    for (let x = 0; x < width; x++) {
        for (let y = 0; y < height; y++) line[y] = field[y * width + x]
        transformLine(line, height, output, hull, edges)
        for (let y = 0; y < height; y++) field[y * width + x] = output[y]
    }
    for (let y = 0; y < height; y++) {
        line.set(field.subarray(y * width, (y + 1) * width))
        transformLine(line, width, output, hull, edges)
        field.set(output.subarray(0, width), y * width)
    }
    return field
}

function signedField(mask: Uint8Array, width: number, height: number, spread: number) {
    const outside = distanceField((i) => mask[i] > 0, width, height)
    const inside = distanceField((i) => mask[i] === 0, width, height)
    const output = new Uint8Array(width * height)
    for (let i = 0; i < output.length; i++) {
        const distance = mask[i] > 0 ? Math.sqrt(inside[i]) - 0.5 : 0.5 - Math.sqrt(outside[i])
        output[i] = Math.round(Math.min(Math.max(0.5 + distance / (2 * spread), 0), 1) * 255)
    }
    return output
}

// Use a system font already available locally; never inject a remote stylesheet.
async function loadFont(font: string, _family: string) {
    await document.fonts.load(font).catch(() => [])
}

async function drawNumerals(device: GpuDevice, texture: GpuTexture, props: DiceAvalancheProps) {
    const { fontFamily, fontStyle, fontWeight } = { ...DEFAULT_FONT, fontStyle: "normal", ...props.font }
    const font = `${fontStyle} ${fontWeight} 79px "${fontFamily}", ${NUMERAL_FONT}`
    await loadFont(font, fontFamily)
    const canvas = document.createElement("canvas")
    canvas.width = ATLAS_WIDTH
    canvas.height = ATLAS_HEIGHT
    const context = canvas.getContext("2d", { willReadFrequently: true })
    if (!context) return
    context.fillStyle = "#000"
    context.fillRect(0, 0, ATLAS_WIDTH, ATLAS_HEIGHT)
    context.fillStyle = "#fff"
    context.font = font
    context.textAlign = "center"
    context.textBaseline = "alphabetic"
    for (let value = 0; value < 21; value++) {
        const x = (value % 7) * ATLAS_CELL + ATLAS_CELL / 2
        const y = Math.floor(value / 7) * ATLAS_CELL + ATLAS_CELL / 2
        const text = String(value)
        const metrics = context.measureText(text)
        const baseline = y + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
        context.fillText(text, x, baseline)
        if (UNDERLINED.has(value)) {
            const width = metrics.width * 0.7
            context.fillRect(x - width / 2, baseline + 8.96, width, 6.4)
        }
    }
    const pixels = context.getImageData(0, 0, ATLAS_WIDTH, ATLAS_HEIGHT).data
    const mask = new Uint8Array(ATLAS_WIDTH * ATLAS_HEIGHT)
    for (let i = 0; i < mask.length; i++) mask[i] = pixels[i * 4] > 127 ? 255 : 0
    const field = signedField(mask, ATLAS_WIDTH, ATLAS_HEIGHT, 12)
    device.queue.writeTexture({ texture }, field, { bytesPerRow: ATLAS_WIDTH }, [ATLAS_WIDTH, ATLAS_HEIGHT])
}

// ---- wgpu-matrix: only what the camera uses

function perspective(fov: number, aspect: number, near: number, far: number, out: Float32Array) {
    const f = Math.tan(Math.PI * 0.5 - 0.5 * fov)
    out.fill(0)
    out[0] = f / aspect
    out[5] = f
    out[10] = far / (near - far)
    out[11] = -1
    out[14] = (far * near) / (near - far)
}

function orthographic(reach: number, near: number, far: number, out: Float32Array) {
    out.fill(0)
    out[0] = 1 / reach
    out[5] = 1 / reach
    out[10] = 1 / (near - far)
    out[14] = near / (near - far)
    out[15] = 1
}

function lookAtOrigin(x: number, y: number, z: number, out: Float32Array) {
    const f = Math.hypot(x, y, z) || 1
    const [fx, fy, fz] = [x / f, y / f, z / f]
    // right = normalize(cross(up, forward)), up' = cross(forward, right), up = +y
    const r = Math.hypot(fz, fx) || 1
    const [rx, rz] = [fz / r, -fx / r]
    const [ux, uy, uz] = [fy * rz, fz * rx - fx * rz, -fy * rx]
    out[0] = rx
    out[1] = ux
    out[2] = fx
    out[3] = 0
    out[4] = 0
    out[5] = uy
    out[6] = fy
    out[7] = 0
    out[8] = rz
    out[9] = uz
    out[10] = fz
    out[11] = 0
    out[12] = -(rx * x + rz * z)
    out[13] = -(ux * x + uy * y + uz * z)
    out[14] = -(fx * x + fy * y + fz * z)
    out[15] = 1
}

function multiply(a: Float32Array, b: Float32Array, out: Float32Array) {
    for (let column = 0; column < 4; column++) {
        const x = b[column * 4]
        const y = b[column * 4 + 1]
        const z = b[column * 4 + 2]
        const w = b[column * 4 + 3]
        out[column * 4] = a[0] * x + a[4] * y + a[8] * z + a[12] * w
        out[column * 4 + 1] = a[1] * x + a[5] * y + a[9] * z + a[13] * w
        out[column * 4 + 2] = a[2] * x + a[6] * y + a[10] * z + a[14] * w
        out[column * 4 + 3] = a[3] * x + a[7] * y + a[11] * z + a[15] * w
    }
}

function rotationX(angle: number, out: Float32Array) {
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    out.fill(0)
    out[0] = out[15] = 1
    out[5] = c
    out[6] = s
    out[9] = -s
    out[10] = c
}

function rotationZ(angle: number, out: Float32Array) {
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    out.fill(0)
    out[10] = out[15] = 1
    out[0] = c
    out[1] = s
    out[4] = -s
    out[5] = c
}

// ---- index.js: frame uniforms, in the order of WGSL's struct Frame

const FRAME_OFFSETS = { viewProjection: 0, view: 16, lightViewProjection: 32, camera: 48, light: 52, pip: 56, material: 60, numeral: 64, grade: 68, lighting: 72, shadow: 76, resolution: 80, lens: 84 }
const FRAME_FLOATS = 88

// Vertex slots: positions, the rest of a vertex, and one Instance per die. Depth-only
// passes never touch the last two floats' worth of work they do not need.
const vec = (format: string, offset: number, shaderLocation: number) => ({ format, offset, shaderLocation })
const POSITION_SLOT = { arrayStride: 12, attributes: [vec("float32x3", 0, 0)] }
const NORMAL_SLOT = { arrayStride: 44, attributes: [vec("float32x3", 0, 1)] }
const SURFACE_SLOT = { arrayStride: 44, attributes: [vec("float32x3", 0, 1), vec("float32x2", 12, 2), vec("float32x3", 20, 3), vec("float32x3", 32, 4)] }
const MODEL_SLOT = { arrayStride: 112, attributes: [0, 1, 2, 3].map((i) => vec("float32x4", i * 16, 5 + i)), stepMode: "instance" }
const DIE_SLOT = { arrayStride: 112, attributes: [0, 1, 2, 3, 4, 5, 6].map((i) => vec("float32x4", i * 16, 5 + i)), stepMode: "instance" }
const POSITION_BUFFERS = [POSITION_SLOT, null, MODEL_SLOT]
const DEPTH_BUFFERS = [POSITION_SLOT, NORMAL_SLOT, MODEL_SLOT]
const SCENE_BUFFERS = [POSITION_SLOT, SURFACE_SLOT, DIE_SLOT]

const DEPTH_FORMAT = "depth24plus"
const NORMAL_DEPTH_FORMAT = "rgba16float"
const SHADOW_FORMAT = "depth32float"
const OCCLUSION_FORMAT = "r8unorm"
const NEAR = 1
const LIGHT_DISTANCE = 40
const DEPTH_RANGE = 80
const CLEAR_DEPTH = 1000
const SAMPLE_COUNT = 4
const REDUCED_MOTION = 0.35
// Drawn before anyone sees them, with the dice still above the frame: the first frames on a
// new device are the slow ones, and these also measure the display, so the pour starts on
// its true cadence. About a quarter of a second.
const WARM_FRAMES = 14

// When the GPU cannot hold the frame, the frame gets longer and nothing else changes (see
// stepLoad). Neither of the usual valves belongs here. A buffer below the screen's own pixels
// is the one thing that reads as a worse picture, and resizing the targets stalls. And the
// physics rate is part of the look: at 180 steps/s the pile settles 10% lower, so changing
// it under load makes the whole pile sink.
// Except that on a screen past this density a stuck GPU may fall back to it, once, for good.
const SOFT_RATIO = 1.5

// index.js ge/_e, tiers by device. `dice` is ours: a phone frame contained strictly would
// ask for 850 dice of 18 px, so containment stops adding dice here and they stay bigger.
interface MeshPart {
    base: number
    count: number
    first: number
}
interface Tier {
    pixelRatio: number
    dice: number
}
const TIER_HIGH: Tier = { dice: 48, pixelRatio: 1.5 }
const TIER_LOW: Tier = { dice: 36, pixelRatio: 1.25 }

function detectTier() {
    const { deviceMemory, hardwareConcurrency } = navigator as Navigator & { deviceMemory?: number }
    const isFine = window.matchMedia("(pointer: fine)").matches
    return isFine && (hardwareConcurrency === undefined || hardwareConcurrency >= 8) && (deviceMemory === undefined || deviceMemory >= 8) ? TIER_HIGH : TIER_LOW
}

// index.js oe and se. Rows and Fill mean what they say at any shape as wide as the
// reference; narrower, the rows grow so the width still holds as many dice, up to the tier.
function measureBox(aspect: number, settings: Settings, tier: Tier): Bounds {
    const { depth, fill, maximum, rows } = settings.bounds
    const size = settings.die.size
    const fit = Math.min(1, aspect / REF_ASPECT)
    const sized = (r: number) => {
        const width = Math.max(size * 2, r * size * aspect)
        return { depth: depth * size, height: r * size, width, wanted: (width / size) * r * depth * fill }
    }
    const allowed = Math.max(tier.dice, sized(rows).wanted)
    let box = sized(rows / fit)
    if (box.wanted > allowed) box = sized((rows / fit) * Math.sqrt(allowed / box.wanted))
    return { count: Math.max(1, Math.min(48, maximum, Math.round(box.wanted))), depth: box.depth, height: box.height, width: box.width }
}

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 800
 */
export default function DiceAvalanche({
    palette = "candy",
    shapes,
    background = "#181818",
    font,
    rows = 14,
    fill = 25,
    roundness = 11,
    variance = 18,
    placement,
    delay = 0,
    pointer,
    gravity = 5,
    press,
    advanced,
    style,
    rollToken = 0,
    onStatusChange,
}: DiceAvalancheProps) {
    const rootRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const props: DiceAvalancheProps = { palette, shapes, font, rows, fill, roundness, variance, placement, delay, pointer, gravity, press, advanced, rollToken }
    const notify = useRef(onStatusChange)
    notify.current = onStatusChange
    const latest = useRef({ props, settings: resolveSettings(props) })
    const onChange = useRef<() => void>(() => {})
    const seen = useRef("")
    const key = JSON.stringify(props)
    if (key !== seen.current) {
        seen.current = key
        latest.current = { props, settings: resolveSettings(props) }
        onChange.current()
    }

    useEffect(() => {
        const root = rootRef.current
        const canvas = canvasRef.current
        const gpu = (navigator as Navigator & { gpu?: GpuEntry }).gpu
        if (!root || !canvas || !gpu) { notify.current?.("unavailable"); return }

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
        const tier = detectTier()
        const context = (() => { try { return canvas.getContext("webgpu") as unknown as GpuCanvasContext | null } catch { return null } })()
        if (!context) { notify.current?.("unavailable"); return }

        let alive = true
        let raf = 0
        let visible = true
        let booted = false
        let revealed = false
        let revealedAt = 0
        let presented = false
        let presentationPending = false
        let presentationFrame = 0
        let revealTimer = 0
        let rebuildTimer = 0
        let needsSolids = false
        let failed = false
        const unavailable = () => {
            if (!alive || failed) return
            failed = true
            cancelAnimationFrame(raf)
            raf = 0
            canvas.style.opacity = "0"
            notify.current?.("unavailable")
        }

        // ---- GPU objects: everything here is rebuilt from nothing after a lost device
        let device: GpuDevice | null = null
        let physics: Physics | null = null
        let physicsPipelines: PhysicsPipelines | null = null
        let solids: Solid[] = createSolids(latest.current.settings)
        let shadowPipeline: GpuPipeline
        let depthPipeline: GpuPipeline
        let prepassPipeline: GpuPipeline
        let scenePipeline: GpuPipeline
        let aoPipeline: GpuPipeline
        let blurPipeline: GpuPipeline
        let frameLayout: GpuLayout
        let sceneLayout: GpuLayout
        let aoLayout: GpuLayout
        let blurLayout: GpuLayout
        let frameBuffer: GpuBuffer
        let postBuffer: GpuBuffer
        let meshBuffers: GpuBuffer[] = []
        let fineParts: MeshPart[] = []
        let nearParts: MeshPart[] = []
        let coarseParts: MeshPart[] = []
        let shadowView: GpuView
        let shadowSampler: GpuSampler
        let linearSampler: GpuSampler
        let numerals: GpuTexture
        let frameGroup: GpuBindGroup
        let sceneGroup: GpuBindGroup
        let aoGroup: GpuBindGroup
        let blurGroup: GpuBindGroup
        let targets: GpuTexture[] = []
        let views: Record<string, GpuView> = {}

        // ---- size
        let W = 0
        let H = 0
        let shown = 1
        let isSoft = false // fell back to SOFT_RATIO
        let wantResize = true
        const size = { height: 0, width: 0 }
        let box: Bounds | null = null

        // ---- pointer: a 0–1 share of the frame, turned into the world at draw time
        const input = { clientX: 0, clientY: 0, isDirty: false, isDown: false, isInside: false, isTouch: false, x: 0, y: 0 }
        const pusherTarget = [0, 0]

        // ---- camera
        const camera = { distance: 10, tanX: 1, tanY: 1, cosTilt: 1, sinTilt: 0, cosRoll: 1, sinRoll: 0, shiftX: 0, shiftY: 0 }
        const eye = [0, 0, 10]
        const light = [0, 0, 0]
        const projection = new Float32Array(16)
        const view = new Float32Array(16)
        const viewBase = new Float32Array(16)
        const viewTilted = new Float32Array(16)
        const viewProjection = new Float32Array(16)
        const rollMatrix = new Float32Array(16)
        const tiltMatrix = new Float32Array(16)
        const lightView = new Float32Array(16)
        const lightProjection = new Float32Array(16)
        const lightViewProjection = new Float32Array(16)
        const frameData = new Float32Array(FRAME_FLOATS)
        const postData = new Float32Array(12)
        const postNext = new Float32Array(12)

        // ---- motion that does not come from the pointer
        const screenTrack = { isTracked: false, velocityX: 0, velocityY: 0, x: 0, y: 0, ax: 0, ay: 0 }
        const tilt = { down: [0, -1, 0], isActive: false, isAsked: false, target: [0, -1, 0] }

        // ---- loop
        let time = 0
        let pending = 0
        let gpuTime = 0
        let timing: { read: GpuBuffer; resolve: GpuBuffer; set: GpuQuerySet; isBusy: boolean } | null = null
        let lastTick = -1
        let lastDraw = -1
        let tick = 0
        let period = 16.7 // ms between display ticks
        let vsyncs = 1 // ticks per frame for 60 fps, or the nearest above it
        let held = 0 // extra ticks per frame while the GPU cannot make that
        let frameGap = 16.7
        let slowFor = 0
        let fastFor = 0
        const climbed = { held: -1, time: -Infinity } // the last narrowing, in case it fails
        let bannedHeld = -1
        let bannedUntil = -Infinity
        let warm = 0 // frames drawn unseen before the pour
        const gaps = new Float64Array(15)
        const sortedGaps = new Float64Array(15)
        let gapCount = 0
        let gapAt = 0

        let palette = latest.current.props.palette ?? "candy"
        let paletteProp = palette
        let pileKey = ""
        let formKey = ""
        let fontKey = ""
        let lastRoll = latest.current.props.rollToken ?? 0
        const keyOfPile = ({ bounds, die: d, intro, weights }: Settings) => JSON.stringify([bounds, d.variance, weights, intro.height, intro.spread])
        const keyOfForm = ({ die: d, physics: p }: Settings) => JSON.stringify([d.roundness, p.particle, p.spacing])
        const keyOfFont = (p: DiceAvalancheProps) => JSON.stringify(p.font ?? null)

        const uploadMeshes = () => {
            const gpuDevice = device as GpuDevice
            for (const buffer of meshBuffers) buffer.destroy()
            const meshes = solids.flatMap(({ coarse, mesh, near }) => [mesh, near, coarse])
            const vertexTotal = meshes.reduce((sum, mesh) => sum + mesh.vertices.length / 14, 0)
            const indexTotal = meshes.reduce((sum, mesh) => sum + mesh.indices.length, 0)
            const positions = new Float32Array(vertexTotal * 3)
            const surfaces = new Float32Array(vertexTotal * 11)
            const indices = new Uint16Array((indexTotal + 1) & ~1) // writeBuffer wants whole words
            let vertexAt = 0
            let indexAt = 0
            const placed = meshes.map(({ indices: list, vertices }) => {
                const count = vertices.length / 14
                for (let i = 0; i < count; i++) {
                    positions.set(vertices.subarray(i * 14, i * 14 + 3), (vertexAt + i) * 3)
                    surfaces.set(vertices.subarray(i * 14 + 3, i * 14 + 14), (vertexAt + i) * 11)
                }
                indices.set(list, indexAt)
                const part = { base: vertexAt, count: list.length, first: indexAt }
                vertexAt += count
                indexAt += list.length
                return part
            })
            fineParts = placed.filter((_, i) => i % 3 === 0)
            nearParts = placed.filter((_, i) => i % 3 === 1)
            coarseParts = placed.filter((_, i) => i % 3 === 2)
            const stored = (label: string, data: Float32Array | Uint16Array, usage: number) => {
                const buffer = gpuDevice.createBuffer({ label, size: data.byteLength, usage: usage | BUFFER_COPY_DST })
                gpuDevice.queue.writeBuffer(buffer, 0, data)
                return buffer
            }
            meshBuffers = [stored("die-positions", positions, BUFFER_VERTEX), stored("die-surfaces", surfaces, BUFFER_VERTEX), stored("die-indices", indices, BUFFER_INDEX)]
        }

        const createPhysics = () => {
            const gpuDevice = device as GpuDevice
            const { settings } = latest.current
            const { intro } = settings
            box = measureBox(W / Math.max(1, H), settings, tier)
            const reach = Math.max(...solids.filter(({ kind }) => settings.weights[kind] > 0).map(({ bound }) => bound * 2), 0)
            const spacing = settings.die.size * (1 + settings.die.variance) * Math.max(1, reach / spawnClearance(1, INTRO_TILT))
            const previous = physics
            const next = new Physics(gpuDevice, physicsPipelines as PhysicsPipelines, box, spawnPoses(box, spacing, intro), solids, settings, PALETTES[palette])
            if (previous) next.materials.set(previous.materials)
            next.writeMaterials(PALETTES[palette])
            physics = next
            previous?.destroy()
        }

        const resizeTargets = (width: number, height: number) => {
            const gpuDevice = device as GpuDevice
            const { ao } = latest.current.settings
            for (const texture of targets) texture.destroy()
            targets = []
            const low = [Math.max(1, Math.round(width * ao.scale)), Math.max(1, Math.round(height * ao.scale))]
            const attachment = TEXTURE_RENDER_ATTACHMENT | TEXTURE_BINDING
            const target = (label: string, format: string, extent: number[], sampleCount = 1) => {
                const texture = gpuDevice.createTexture({ format, label, sampleCount, size: extent, usage: sampleCount > 1 ? TEXTURE_RENDER_ATTACHMENT : attachment })
                targets.push(texture)
                return texture.createView()
            }
            const format = gpu.getPreferredCanvasFormat()
            views = {
                depth: target("scene-depth", DEPTH_FORMAT, [width, height], SAMPLE_COUNT),
                multisample: target("scene-multisample", format, [width, height], SAMPLE_COUNT),
                normalDepth: target("normal-depth", NORMAL_DEPTH_FORMAT, low),
                normalDepthDepth: target("normal-depth-depth", DEPTH_FORMAT, low),
                occlusion: target("occlusion", OCCLUSION_FORMAT, low),
                occlusionRaw: target("occlusion-raw", OCCLUSION_FORMAT, low),
            }
            const postGroup = (layout: GpuLayout, textures: GpuView[]) =>
                gpuDevice.createBindGroup({
                    entries: [{ binding: 0, resource: { buffer: postBuffer } }, { binding: 1, resource: linearSampler }, ...textures.map((resource, i) => ({ binding: i + 2, resource }))],
                    layout,
                })
            aoGroup = postGroup(aoLayout, [views.normalDepth])
            blurGroup = postGroup(blurLayout, [views.occlusionRaw, views.normalDepth])
            sceneGroup = gpuDevice.createBindGroup({
                entries: [
                    { binding: 0, resource: shadowView },
                    { binding: 1, resource: shadowSampler },
                    { binding: 2, resource: views.occlusion },
                    { binding: 3, resource: linearSampler },
                    { binding: 4, resource: numerals.createView() },
                    { binding: 5, resource: views.normalDepth },
                ],
                label: "scene",
                layout: sceneLayout,
            })
        }

        // Only ever called right before a draw, so a wiped buffer is never presented.
        const applySize = () => {
            wantResize = false
            if (!physics) return
            const ratio = Math.min(tier.pixelRatio, (window.devicePixelRatio || 1) * Math.min(2, Math.max(1, shown)))
            const sharp = isSoft ? Math.min(ratio, SOFT_RATIO) : ratio
            const bufferScale = Math.min(sharp, Math.sqrt(PIXEL_CAP / Math.max(1, W * H)))
            const width = Math.max(1, Math.round(W * bufferScale))
            const height = Math.max(1, Math.round(H * bufferScale))
            if (width !== size.width || height !== size.height) {
                size.width = canvas.width = width
                size.height = canvas.height = height
                resizeTargets(width, height)
            }
            const next = measureBox(W / Math.max(1, H), latest.current.settings, tier)
            box = next
            physics.resize(next.width, next.height)
            // Walls can take a small change (a phone's URL bar). A much bigger box needs
            // more dice than this one has, so it pours again, once the drag has stopped.
            const ratioOfDice = next.count / physics.count
            if (ratioOfDice > 1.4 || ratioOfDice < 0.7) scheduleRebuild()
        }

        const scheduleRebuild = () => {
            window.clearTimeout(rebuildTimer)
            rebuildTimer = window.setTimeout(() => {
                if (!alive || !device) return
                if (needsSolids) {
                    needsSolids = false
                    solids = createSolids(latest.current.settings)
                    uploadMeshes()
                }
                createPhysics()
                wake()
            }, 160)
        }

        const updateCamera = () => {
            const { camera: lens, light: lamp, placement: place } = latest.current.settings
            const { depth, height, width } = box as Bounds
            const aspect = size.width / Math.max(1, size.height)
            const tanY = Math.tan((lens.fov * Math.PI) / 360)
            const tanX = tanY * aspect
            const distance = depth / 2 + height / (2 * tanY)
            const roll = (-place.angle * Math.PI) / 180
            const lean = (-place.tilt * Math.PI) / 180
            camera.distance = distance
            camera.tanX = tanX
            camera.tanY = tanY
            camera.cosRoll = Math.cos(roll)
            camera.sinRoll = Math.sin(roll)
            camera.cosTilt = Math.cos(lean)
            camera.sinTilt = Math.sin(lean)
            camera.shiftX = (place.x / 100) * 2
            camera.shiftY = (-place.y / 100) * 2
            eye[0] = 0
            eye[1] = distance * camera.sinTilt
            eye[2] = distance * camera.cosTilt
            perspective((lens.fov * Math.PI) / 180, aspect, NEAR, distance + DEPTH_RANGE, projection)
            // Placement: the offsets are a lens shift, so nothing swings; Angle rolls the
            // camera; Tilt turns the box under it, about the box's own centre.
            projection[8] -= camera.shiftX
            projection[9] -= camera.shiftY
            lookAtOrigin(0, 0, distance, viewBase)
            rotationX(lean, tiltMatrix)
            rotationZ(roll, rollMatrix)
            multiply(viewBase, tiltMatrix, viewTilted)
            multiply(rollMatrix, viewTilted, view)
            multiply(projection, view, viewProjection)
            light[0] = Math.cos(lamp.elevation) * Math.sin(lamp.azimuth)
            light[1] = Math.sin(lamp.elevation)
            light[2] = Math.cos(lamp.elevation) * Math.cos(lamp.azimuth)
            const reach = Math.max(width, height) * 0.5 + depth + 2
            lookAtOrigin(light[0] * LIGHT_DISTANCE, light[1] * LIGHT_DISTANCE, light[2] * LIGHT_DISTANCE, lightView)
            orthographic(reach, 1, DEPTH_RANGE, lightProjection)
            multiply(lightProjection, lightView, lightViewProjection)
        }

        const put = (offset: number, a: number, b: number, c: number, d: number) => {
            frameData[offset] = a
            frameData[offset + 1] = b
            frameData[offset + 2] = c
            frameData[offset + 3] = d
        }

        const updateFrame = () => {
            const { ao, die: d, grade, light: lamp, shadow } = latest.current.settings
            const gpuDevice = device as GpuDevice
            const { width, height } = size
            frameData.set(viewProjection, FRAME_OFFSETS.viewProjection)
            frameData.set(view, FRAME_OFFSETS.view)
            frameData.set(lightViewProjection, FRAME_OFFSETS.lightViewProjection)
            put(FRAME_OFFSETS.camera, eye[0], eye[1], eye[2], time)
            put(FRAME_OFFSETS.light, light[0], light[1], light[2], lamp.key)
            put(FRAME_OFFSETS.pip, d.pipRadius, d.pipSpacing, d.pipDepth, lamp.sheen)
            put(FRAME_OFFSETS.material, lamp.wrap, lamp.shade, 0, 0)
            put(FRAME_OFFSETS.numeral, d.numeral, d.numeralWeight, d.numeralDepth, 0)
            put(FRAME_OFFSETS.grade, grade.exposure, grade.contrast, grade.saturation, grade.grain)
            put(FRAME_OFFSETS.lighting, lamp.ambient, lamp.bounce, lamp.specular, shadow.strength)
            put(FRAME_OFFSETS.shadow, 1 / SHADOW_SIZE, shadow.bias, lamp.softness, 0)
            put(FRAME_OFFSETS.resolution, width, height, 1 / width, 1 / height)
            put(FRAME_OFFSETS.lens, camera.tanX, camera.tanY, NEAR, camera.distance + DEPTH_RANGE)
            gpuDevice.queue.writeBuffer(frameBuffer, 0, frameData)
            postNext[0] = width
            postNext[1] = height
            postNext[2] = 1 / width
            postNext[3] = 1 / height
            postNext[4] = camera.tanX
            postNext[5] = camera.tanY
            // Near and far in the original, and unused there; the lens shift lives here.
            postNext[6] = camera.shiftX
            postNext[7] = camera.shiftY
            postNext[8] = ao.radius
            postNext[9] = ao.bias
            postNext[10] = ao.intensity
            postNext[11] = 0
            let isChanged = false
            for (let i = 0; i < 12; i++) if (postNext[i] !== postData[i]) isChanged = true
            if (isChanged) {
                postData.set(postNext)
                gpuDevice.queue.writeBuffer(postBuffer, 0, postData)
            }
        }

        // The ray through the pointer, met with the plane of the pile. With Placement at
        // rest this is index.js pointerWorld(); the rest inverts updateCamera's turn.
        const pointerWorld = () => {
            const { cosRoll, cosTilt, distance, shiftX, shiftY, sinRoll, sinTilt, tanX, tanY } = camera
            const cx = (input.x * 2 - 1 - shiftX) * tanX
            const cy = (1 - input.y * 2 - shiftY) * tanY
            const dx = cx * cosRoll + cy * sinRoll
            const rolledY = -cx * sinRoll + cy * cosRoll
            const dy = rolledY * cosTilt - sinTilt
            const dz = rolledY * sinTilt * -1 - cosTilt
            const t = Math.abs(dz) > 1e-4 ? -eye[2] / dz : distance
            pusherTarget[0] = dx * t
            pusherTarget[1] = eye[1] + dy * t
        }

        const trackScreen = (dt: number) => {
            const { maximum, smoothing } = latest.current.settings.shake
            const { screenX, screenY } = window
            const track = screenTrack
            track.ax = track.ay = 0
            if (!track.isTracked || dt <= 0) {
                track.isTracked = true
                track.velocityX = track.velocityY = 0
                track.x = screenX
                track.y = screenY
                return
            }
            const worldPerPixel = (2 * camera.tanY * camera.distance) / Math.max(1, H)
            const smooth = ease(smoothing, dt)
            const velocityX = track.velocityX + (((screenX - track.x) / dt) * worldPerPixel - track.velocityX) * smooth
            const velocityY = track.velocityY + ((-(screenY - track.y) / dt) * worldPerPixel - track.velocityY) * smooth
            const ax = (velocityX - track.velocityX) / dt
            const ay = (velocityY - track.velocityY) / dt
            const amount = Math.hypot(ax, ay)
            const limit = amount > maximum ? maximum / amount : 1
            track.velocityX = velocityX
            track.velocityY = velocityY
            track.x = screenX
            track.y = screenY
            track.ax = ax * limit
            track.ay = ay * limit
        }

        const leanTilt = (dt: number) => {
            if (!tilt.isActive) return
            const smooth = ease(latest.current.settings.tilt.smoothing, dt)
            const next = tilt.down.map((v, i) => v + (tilt.target[i] - v) * smooth)
            const norm = Math.hypot(next[0], next[1], next[2]) || 1
            tilt.down = next.map((v) => v / norm)
            physics?.lean(tilt.down)
        }

        const isPointerActive = () => revealed && input.isInside && (!input.isTouch || input.isDown)

        const drawDice = (pass: GpuPass, sim: Physics, parts: MeshPart[]) => {
            pass.setVertexBuffer(0, meshBuffers[0])
            pass.setVertexBuffer(1, meshBuffers[1])
            pass.setVertexBuffer(2, sim.instanceBuffer)
            pass.setIndexBuffer(meshBuffers[2], "uint16")
            for (let i = 0; i < parts.length; i++) {
                const instances = sim.kindCounts[i]
                if (instances > 0) pass.drawIndexed(parts[i].count, instances, parts[i].first, parts[i].base, sim.kindFirsts[i])
            }
        }

        const renderFrame = (dt: number) => {
            const gpuDevice = device as GpuDevice
            const sim = physics as Physics
            const { settings } = latest.current
            sim.settings = settings
            time += dt
            updateCamera()
            if (input.isDirty) {
                input.isDirty = false
                const rect = root.getBoundingClientRect()
                input.x = (input.clientX - rect.left) / Math.max(1, rect.width)
                input.y = (input.clientY - rect.top) / Math.max(1, rect.height)
            }
            pointerWorld()
            updateFrame()
            const encoder = gpuDevice.createCommandEncoder({ label: "frame" })
            trackScreen(dt)
            sim.move(screenTrack.ax, screenTrack.ay)
            leanTilt(dt)
            const timed = timing && !timing.isBusy ? timing : null
            sim.update(encoder, dt, pusherTarget, isPointerActive(), reducedMotion.matches ? REDUCED_MOTION : 1, timed ? { beginningOfPassWriteIndex: 0, querySet: timed.set } : undefined)

            const shadowPass = encoder.beginRenderPass({
                colorAttachments: [],
                depthStencilAttachment: { depthClearValue: 1, depthLoadOp: "clear", depthStoreOp: "store", view: shadowView },
                label: "shadow",
            })
            shadowPass.setPipeline(shadowPipeline)
            shadowPass.setBindGroup(0, frameGroup)
            drawDice(shadowPass, sim, coarseParts)
            shadowPass.end()

            const depthPass = encoder.beginRenderPass({
                colorAttachments: [{ clearValue: [0, 0, 1, CLEAR_DEPTH], loadOp: "clear", storeOp: "store", view: views.normalDepth }],
                depthStencilAttachment: { depthClearValue: 1, depthLoadOp: "clear", depthStoreOp: "discard", view: views.normalDepthDepth },
                label: "normal-depth",
            })
            depthPass.setPipeline(depthPipeline)
            depthPass.setBindGroup(0, frameGroup)
            drawDice(depthPass, sim, coarseParts)
            depthPass.end()

            const fullscreen = (pipeline: GpuPipeline, group: GpuBindGroup, target: GpuView) => {
                const pass = encoder.beginRenderPass({ colorAttachments: [{ clearValue: [1, 1, 1, 1], loadOp: "clear", storeOp: "store", view: target }] })
                pass.setPipeline(pipeline)
                pass.setBindGroup(0, group)
                pass.draw(3)
                pass.end()
            }
            fullscreen(aoPipeline, aoGroup, views.occlusionRaw)
            fullscreen(blurPipeline, blurGroup, views.occlusion)

            const scenePass = encoder.beginRenderPass({
                colorAttachments: [{ clearValue: [0, 0, 0, 0], loadOp: "clear", resolveTarget: context.getCurrentTexture().createView(), storeOp: "discard", view: views.multisample }],
                depthStencilAttachment: { depthClearValue: 1, depthLoadOp: "clear", depthStoreOp: "discard", view: views.depth },
                label: "scene",
                timestampWrites: timed ? { endOfPassWriteIndex: 1, querySet: timed.set } : undefined,
            })
            const parts = size.height / (box as Bounds).height > FINE_DIE_PX ? fineParts : nearParts
            scenePass.setPipeline(prepassPipeline)
            scenePass.setBindGroup(0, frameGroup)
            drawDice(scenePass, sim, parts)
            scenePass.setPipeline(scenePipeline)
            scenePass.setBindGroup(1, sceneGroup)
            drawDice(scenePass, sim, parts)
            scenePass.end()

            if (timed) {
                encoder.resolveQuerySet(timed.set, 0, 2, timed.resolve, 0)
                encoder.copyBufferToBuffer(timed.resolve, 0, timed.read, 0, 16)
            }
            gpuDevice.queue.submit([encoder.finish()])
            sim.afterSubmit()
            pending++
            const submitted = gpuDevice.queue.onSubmittedWorkDone()
            submitted.then(() => {
                pending--
            }).catch(unavailable)
            // Keep the host's CSS fallback visible through setup, warm-up and the first visible pour.
            if (revealed && !presented && !presentationPending && performance.now() - revealedAt >= 500) {
                presentationPending = true
                submitted.then(() => {
                    if (!alive || failed) return
                    presentationFrame = requestAnimationFrame(() => {
                        presentationFrame = requestAnimationFrame(() => {
                            if (!alive || failed) return
                            presented = true
                            notify.current?.("ready")
                        })
                    })
                }).catch(unavailable)
            }
            if (timed) {
                timed.isBusy = true
                timed.read
                    .mapAsync(MAP_READ)
                    .then(() => {
                        const [begin, end] = new BigInt64Array(timed.read.getMappedRange())
                        const ms = Number(end - begin) / 1e6
                        timed.read.unmap()
                        timed.isBusy = false
                        if (ms > 0 && ms < 1000) gpuTime = gpuTime === 0 ? ms : gpuTime + (ms - gpuTime) * 0.15
                    })
                    .catch(() => {})
            }
        }

        // Frames stay locked to whole vsyncs, so a slow GPU gets a steady cadence rather than a
        // jittery one. If frames run over, because of this GPU work or anything else on the
        // machine, a very dense screen falls back to SOFT_RATIO and then the frame widens,
        // toward 30 fps. As soon as the GPU would fit the next narrower frame it goes back,
        // and only a narrowing that fails at once is left alone for a while. GPU time decides
        // that, since rAF itself slows with the GPU and Framer's canvas ticks at 30 Hz.
        const stepLoad = (dt: number, now: number) => {
            const ticks = vsyncs + held
            const slot = ticks * period
            const load = timing ? Math.max(gpuTime, frameGap * 0.9) : frameGap / 1.25
            slowFor = load > slot * 0.97 ? slowFor + dt : 0
            if (slowFor > 0.4) {
                slowFor = fastFor = 0
                if (slot >= 15 && !isSoft && (window.devicePixelRatio || 1) > SOFT_RATIO) {
                    isSoft = true
                    wantResize = true
                } else if (slot < 30) {
                    if (now - climbed.time < 3000) {
                        bannedHeld = climbed.held
                        bannedUntil = now + 10000
                    }
                    held++
                }
                return
            }
            if (held === 0) return
            const fits = !timing || gpuTime < (ticks - 1) * period * 0.82
            fastFor = fits ? fastFor + dt : 0
            if (fastFor > (timing ? 1.5 : 5) && (held - 1 !== bannedHeld || now > bannedUntil)) {
                fastFor = 0
                held--
                climbed.held = held
                climbed.time = now
            }
        }

        const park = () => {
            lastTick = -1
            lastDraw = -1
            screenTrack.isTracked = false
        }

        const frame = (now: number) => {
            raf = 0
            const sim = physics
            if (!alive || !visible || !sim || !device) return
            if (lastTick >= 0) {
                gaps[gapAt] = now - lastTick
                gapAt = (gapAt + 1) % gaps.length
                gapCount = Math.min(gapCount + 1, gaps.length)
                if (gapCount === gaps.length) {
                    sortedGaps.set(gaps)
                    sortedGaps.sort()
                    // The fast end of the gaps: a busy GPU delays ticks, and the median would read
                    // that as a slower display and change gear in the middle of the pour.
                    period = Math.max(1, sortedGaps[3])
                    // At most about 60 fps. On a 165 Hz panel 82 fps looks no smoother and keeps
                    // the chip 40% busier, and that is what makes a laptop throttle a few seconds in.
                    const x = 16.7 / period
                    if (x < vsyncs - 0.3 || x >= vsyncs + 0.85) vsyncs = Math.max(1, Math.floor(x + 0.3))
                }
            }
            lastTick = now
            if (++tick < vsyncs + held || pending >= 2) {
                raf = requestAnimationFrame(frame)
                return
            }
            tick = 0
            const dt = lastDraw < 0 ? 1 / 60 : Math.min(0.1, (now - lastDraw) / 1000)
            if (lastDraw >= 0) {
                frameGap += (now - lastDraw - frameGap) * 0.15
                stepLoad(dt, now)
            }
            lastDraw = now
            const isMoving = revealed && (sim.isBusy || Math.abs((isPointerActive() ? 1 : 0) - sim.presence) > 0.01)
            const isWarming = warm < WARM_FRAMES
            if (wantResize) applySize()
            try { renderFrame(isMoving || isWarming ? dt : 0) } catch { unavailable(); return }
            if (isWarming && ++warm === WARM_FRAMES) reveal()
            if (isMoving || isWarming) raf = requestAnimationFrame(frame)
            else park()
        }

        function wake() {
            if (raf === 0 && alive && visible && physics) raf = requestAnimationFrame(frame)
        }

        const stir = () => {
            physics?.stir()
            wake()
        }

        const reveal = () => {
            if (revealed || revealTimer) return
            revealTimer = window.setTimeout(
                () => {
                    if (!alive || failed) return
                    revealed = true
                    revealedAt = performance.now()
                    canvas.style.transition = `opacity ${reducedMotion.matches ? 0.4 : latest.current.settings.intro.fade}s`
                    canvas.style.opacity = "1"
                    stir()
                },
                (latest.current.props.delay ?? 0) * 1000,
            )
        }

        const rollPile = () => {
            if (!revealed || !physics) return
            physics.press(0, false)
            if (latest.current.settings.recolor.cycle) {
                palette = PALETTE_CYCLE[(PALETTE_CYCLE.indexOf(palette) + 1) % PALETTE_CYCLE.length]
                physics.recolorFrom(0, 0, PALETTES[palette])
            }
            stir()
        }

        onChange.current = () => {
            if (!physics) return
            const { props: next, settings } = latest.current
            if ((next.rollToken ?? 0) !== lastRoll) {
                lastRoll = next.rollToken ?? 0
                rollPile()
            }
            const nextPalette = next.palette ?? "candy"
            if (nextPalette !== paletteProp) {
                paletteProp = nextPalette
                palette = nextPalette
                physics.recolorFrom(0, 0, PALETTES[palette])
            }
            const nextForm = keyOfForm(settings)
            const nextPile = keyOfPile(settings)
            const nextFont = keyOfFont(next)
            if (nextForm !== formKey) {
                formKey = nextForm
                pileKey = nextPile
                needsSolids = true
                scheduleRebuild()
            } else if (nextPile !== pileKey) {
                pileKey = nextPile
                scheduleRebuild()
            }
            if (nextFont !== fontKey) {
                fontKey = nextFont
                if (device)
                    drawNumerals(device, numerals, next).then(() => {
                        wake()
                    })
            }
            wake()
        }

        const boot = async () => {
            booted = true
            // High performance, as the original: this needs compute, and it only runs while dice
            // are moving. Chrome on Windows ignores the request and uses the system's choice.
            const adapter = await gpu.requestAdapter({ powerPreference: "high-performance" })
            // A software adapter runs this at 2 fps with a core pinned. The Background is better.
            if (!alive) return
            if (!adapter || adapter.info?.isFallbackAdapter) { unavailable(); return }
            const hasTimestamps = adapter.features.has("timestamp-query")
            const gpuDevice = await adapter.requestDevice({ label: "dice", requiredFeatures: hasTimestamps ? ["timestamp-query"] : [] })
            if (!alive) {
                gpuDevice.destroy()
                return
            }
            device = gpuDevice
            gpuDevice.addEventListener?.("uncapturederror", unavailable)
            warm = 0
            timing = hasTimestamps
                ? {
                      isBusy: false,
                      read: gpuDevice.createBuffer({ label: "timing-read", size: 16, usage: BUFFER_MAP_READ | BUFFER_COPY_DST }),
                      resolve: gpuDevice.createBuffer({ label: "timing", size: 16, usage: BUFFER_QUERY_RESOLVE | BUFFER_COPY_SRC }),
                      set: gpuDevice.createQuerySet({ count: 2, type: "timestamp" }),
                  }
                : null
            const format = gpu.getPreferredCanvasFormat()
            context.configure({ alphaMode: "premultiplied", device: gpuDevice, format })

            // The embedded host restores its CSS fallback after a lost device; do not retry forever.
            gpuDevice.lost.then(() => {
                unavailable()
            })

            const both = STAGE_VERTEX | STAGE_FRAGMENT
            frameLayout = gpuDevice.createBindGroupLayout({
                entries: [{ binding: 0, buffer: { type: "uniform" }, visibility: both }],
                label: "frame",
            })
            sceneLayout = gpuDevice.createBindGroupLayout({
                entries: [
                    { binding: 0, texture: { sampleType: "depth" }, visibility: STAGE_FRAGMENT },
                    { binding: 1, sampler: { type: "comparison" }, visibility: STAGE_FRAGMENT },
                    { binding: 2, texture: { sampleType: "float" }, visibility: STAGE_FRAGMENT },
                    { binding: 3, sampler: { type: "filtering" }, visibility: STAGE_FRAGMENT },
                    { binding: 4, texture: { sampleType: "float" }, visibility: STAGE_FRAGMENT },
                    { binding: 5, texture: { sampleType: "float" }, visibility: STAGE_FRAGMENT },
                ],
                label: "scene",
            })
            const postLayout = (textures: number) =>
                gpuDevice.createBindGroupLayout({
                    entries: [
                        { binding: 0, buffer: { type: "uniform" }, visibility: STAGE_FRAGMENT },
                        { binding: 1, sampler: { type: "filtering" }, visibility: STAGE_FRAGMENT },
                        ...Array.from({ length: textures }, (_, i) => ({ binding: i + 2, texture: { sampleType: "float" }, visibility: STAGE_FRAGMENT })),
                    ],
                })
            aoLayout = postLayout(1)
            blurLayout = postLayout(2)
            frameBuffer = gpuDevice.createBuffer({ label: "frame", size: FRAME_FLOATS * 4, usage: BUFFER_UNIFORM | BUFFER_COPY_DST })
            postBuffer = gpuDevice.createBuffer({ label: "post", size: 48, usage: BUFFER_UNIFORM | BUFFER_COPY_DST })
            frameGroup = gpuDevice.createBindGroup({ entries: [{ binding: 0, resource: { buffer: frameBuffer } }], label: "frame", layout: frameLayout })
            postData.fill(0)
            shadowView = gpuDevice.createTexture({ format: SHADOW_FORMAT, label: "shadow", size: [SHADOW_SIZE, SHADOW_SIZE], usage: TEXTURE_RENDER_ATTACHMENT | TEXTURE_BINDING }).createView()
            shadowSampler = gpuDevice.createSampler({ compare: "less-equal", magFilter: "linear", minFilter: "linear" })
            linearSampler = gpuDevice.createSampler({ addressModeU: "clamp-to-edge", addressModeV: "clamp-to-edge", magFilter: "linear", minFilter: "linear" })
            numerals = gpuDevice.createTexture({ format: "r8unorm", label: "numerals", size: [ATLAS_WIDTH, ATLAS_HEIGHT], usage: TEXTURE_BINDING | TEXTURE_COPY_DST })
            uploadMeshes()

            const module = gpuDevice.createShaderModule({ code: RENDER_WGSL, label: "dice" })
            const framePipelineLayout = gpuDevice.createPipelineLayout({ bindGroupLayouts: [frameLayout] })
            const scenePipelineLayout = gpuDevice.createPipelineLayout({ bindGroupLayouts: [frameLayout, sceneLayout] })
            const primitive = { cullMode: "back", topology: "triangle-list" }
            const multisample = { count: SAMPLE_COUNT }
            const fullscreenPipeline = (code: string, label: string, layout: GpuLayout) => {
                const shader = gpuDevice.createShaderModule({ code, label })
                return gpuDevice.createRenderPipelineAsync({
                    fragment: { entryPoint: "fs", module: shader, targets: [{ format: OCCLUSION_FORMAT }] },
                    label,
                    layout: gpuDevice.createPipelineLayout({ bindGroupLayouts: [layout] }),
                    primitive: { topology: "triangle-list" },
                    vertex: { entryPoint: "vs", module: shader },
                })
            }
            const created = await Promise.all([
                gpuDevice.createRenderPipelineAsync({
                    depthStencil: { depthBias: 2, depthBiasSlopeScale: 2, depthCompare: "less", depthWriteEnabled: true, format: SHADOW_FORMAT },
                    label: "dice-shadow",
                    layout: framePipelineLayout,
                    primitive,
                    vertex: { buffers: POSITION_BUFFERS, entryPoint: "vsShadow", module },
                }),
                gpuDevice.createRenderPipelineAsync({
                    depthStencil: { depthCompare: "less", depthWriteEnabled: true, format: DEPTH_FORMAT },
                    fragment: { entryPoint: "fsDepth", module, targets: [{ format: NORMAL_DEPTH_FORMAT }] },
                    label: "dice-depth",
                    layout: framePipelineLayout,
                    primitive,
                    vertex: { buffers: DEPTH_BUFFERS, entryPoint: "vsDepth", module },
                }),
                gpuDevice.createRenderPipelineAsync({
                    depthStencil: { depthCompare: "less", depthWriteEnabled: true, format: DEPTH_FORMAT },
                    fragment: { entryPoint: "fsPrepass", module, targets: [{ format, writeMask: 0 }] },
                    label: "dice-prepass",
                    layout: framePipelineLayout,
                    multisample,
                    primitive,
                    vertex: { buffers: POSITION_BUFFERS, entryPoint: "vsPrepass", module },
                }),
                gpuDevice.createRenderPipelineAsync({
                    depthStencil: { depthCompare: "less-equal", depthWriteEnabled: false, format: DEPTH_FORMAT },
                    fragment: { entryPoint: "fs", module, targets: [{ format }] },
                    label: "dice-scene",
                    layout: scenePipelineLayout,
                    multisample,
                    primitive,
                    vertex: { buffers: SCENE_BUFFERS, entryPoint: "vs", module },
                }),
                fullscreenPipeline(AO_WGSL, "ao", aoLayout),
                fullscreenPipeline(BLUR_WGSL, "ao-blur", blurLayout),
                createPhysicsPipelines(gpuDevice),
                drawNumerals(gpuDevice, numerals, latest.current.props),
            ])
            ;[shadowPipeline, depthPipeline, prepassPipeline, scenePipeline, aoPipeline, blurPipeline] = created as unknown as GpuPipeline[]
            physicsPipelines = created[6]
            if (!alive || device !== gpuDevice) return
            const { props: current, settings } = latest.current
            palette = current.palette ?? "candy"
            paletteProp = palette
            pileKey = keyOfPile(settings)
            formKey = keyOfForm(settings)
            fontKey = keyOfFont(current)
            createPhysics()
            wantResize = true
            wake()
        }

        // ---- input

        const onPointerMove = (e: PointerEvent) => {
            // Chrome re-sends moves at the same spot after layout; a still cursor stays still.
            if (e.clientX === input.clientX && e.clientY === input.clientY && input.isInside) return
            input.clientX = e.clientX
            input.clientY = e.clientY
            input.isDirty = true
            input.isInside = true
            input.isTouch = e.pointerType !== "mouse"
            stir()
        }

        const onPointerDown = (e: PointerEvent) => {
            input.clientX = e.clientX
            input.clientY = e.clientY
            input.isDirty = true
            input.isDown = true
            input.isInside = true
            input.isTouch = e.pointerType !== "mouse"
            if (e.pointerType === "mouse") root.setPointerCapture?.(e.pointerId)
            if (!revealed || !physics) return
            const { flip, recolor } = latest.current.settings
            const rect = root.getBoundingClientRect()
            input.x = (e.clientX - rect.left) / Math.max(1, rect.width)
            input.y = (e.clientY - rect.top) / Math.max(1, rect.height)
            input.isDirty = false
            pointerWorld()
            if (flip.enabled) physics.press(pusherTarget[0], !input.isTouch)
            if (recolor.cycle) {
                palette = PALETTE_CYCLE[(PALETTE_CYCLE.indexOf(palette) + 1) % PALETTE_CYCLE.length]
                physics.recolorFrom(pusherTarget[0], pusherTarget[1], PALETTES[palette])
            }
            stir()
        }

        const onPointerUp = () => {
            input.isDown = false
            physics?.release()
            stir()
        }

        const onPointerLeave = () => {
            input.isInside = false
            stir()
        }

        const onScroll = () => {
            if (input.isInside) input.isDirty = true
        }

        // Device-orientation sensors and permission prompts are intentionally disabled in this site.
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Enter" && event.key !== " ") return
            event.preventDefault()
            rollPile()
        }

        const onVisibility = () => {
            visible = !document.hidden && document.hasFocus() && isOnScreen
            if (visible) wake()
            else { cancelAnimationFrame(raf); raf = 0; park() }
        }

        // Moving the window shakes the box, and a window move fires no event, so a parked
        // loop looks every quarter second.
        const windowWatch = latest.current.settings.shake.strength > 0 ? window.setInterval(() => {
            if (raf !== 0 || !visible || !revealed) return
            if (window.screenX !== screenTrack.x || window.screenY !== screenTrack.y) stir()
        }, 250) : 0

        let isOnScreen = true
        const io = new IntersectionObserver((entries) => {
            isOnScreen = entries[entries.length - 1].isIntersecting
            visible = !document.hidden && document.hasFocus() && isOnScreen
            if (!visible) { cancelAnimationFrame(raf); raf = 0; park(); return }
            if (physics && warm >= WARM_FRAMES) reveal()
            wake()
        })
        io.observe(root)

        const ro = new ResizeObserver((entries) => {
            const { width, height } = entries[entries.length - 1].contentRect
            if (width <= 0 || height <= 0) return
            W = width
            H = height
            const measured = root.getBoundingClientRect().width / W
            if (Math.abs(measured - shown) > shown * 0.05) shown = measured
            input.isDirty = input.isInside
            if (!booted) boot().catch(unavailable)
            wantResize = true
            wake()
        })
        ro.observe(root)

        root.addEventListener("pointermove", onPointerMove)
        root.addEventListener("pointerdown", onPointerDown)
        root.addEventListener("pointerup", onPointerUp)
        root.addEventListener("pointercancel", onPointerUp)
        root.addEventListener("pointerleave", onPointerLeave)
        root.addEventListener("keydown", onKeyDown)
        window.addEventListener("scroll", onScroll, { capture: true, passive: true })
        document.addEventListener("visibilitychange", onVisibility)
        window.addEventListener("focus", onVisibility)
        window.addEventListener("blur", onVisibility)

        return () => {
            alive = false
            onChange.current = () => {}
            cancelAnimationFrame(raf)
            cancelAnimationFrame(presentationFrame)
            window.clearTimeout(revealTimer)
            window.clearTimeout(rebuildTimer)
            window.clearInterval(windowWatch)
            ro.disconnect()
            io.disconnect()
            root.removeEventListener("pointermove", onPointerMove)
            root.removeEventListener("pointerdown", onPointerDown)
            root.removeEventListener("pointerup", onPointerUp)
            root.removeEventListener("pointercancel", onPointerUp)
            root.removeEventListener("pointerleave", onPointerLeave)
            root.removeEventListener("keydown", onKeyDown)
            window.removeEventListener("scroll", onScroll, { capture: true })
            document.removeEventListener("visibilitychange", onVisibility)
            window.removeEventListener("focus", onVisibility)
            window.removeEventListener("blur", onVisibility)
            physics?.destroy()
            device?.removeEventListener?.("uncapturederror", unavailable)
            device?.destroy()
            context.unconfigure?.()
        }
    }, [])

    return (
        <div
            ref={rootRef}
            tabIndex={0}
            role="group"
            aria-label="Interactive dice. Press Enter or Space to roll, or move and press inside the tray."
            style={{
                ...style,
                aspectRatio: "1200 / 800",
                background,
                height: "100%",
                overflow: "hidden",
                position: "relative",
                touchAction: "pan-y",
                userSelect: "none",
                width: "100%",
            }}
        >
            <canvas ref={canvasRef} aria-label="A pile of mixed dice that tumble when the pointer moves through them" role="img" style={{ display: "block", height: "100%", inset: 0, opacity: 0, position: "absolute", width: "100%" }} />
        </div>
    )
}

