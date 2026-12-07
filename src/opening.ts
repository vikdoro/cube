import { faceOf, SLOTS, toBoard, type CubeState, type Face, type View } from 'flatcube'
import { easeInOut, LID_PLATE, placements, RING, UNIT, type Point, type Polygon } from 'flatcube/board'

/*
 * The opening: the cube as a solid thing in 3D that opens up into the board. It spins, the camera rises over it, the
 * lid swings open on its far edge and the camera drops into the box, until the perspective of looking into an open
 * box from just above its rim is the board's fan. A last short morph lands every sticker on the board's own shape, so
 * the real board can take over without a jump. Pure, no Vue (the component that plays it is separate). A short
 * version, for later visits, skips to the drop into the box. See docs/milestones/01-opening/01-opening-timeline.md.
 *
 * Board coordinates throughout (see flatcube's view.ts): +y down into the box (the middle face is its bottom), -y
 * up out of it (the lid), +x to the right and +z towards you (the near side). One sticker is one unit.
 */

type V3 = readonly [number, number, number]
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (k: number): V3 => [k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0]

// as the board colours them (flatcube keeps its palette private)
const COLOURS: Record<Face, string> = { U: '#ffd60a', R: '#ea3a30', F: '#2fb357', D: '#f4f4f6', L: '#ff8f1f', B: '#1f6fe5' }

// the final camera: just above the rim, as close as makes the middle face (RING[0]) and the rim (RING[3]) the
// sizes the board draws them. The focal length stays in step with the distance all the way, so the cube keeps its
// size on screen while the perspective deepens (a dolly zoom)
const MID = RING[0], RIM = RING[3]
const ABOVE_RIM = 3 / (RIM / MID - 1)
const FINAL_DIST = 1.5 + ABOVE_RIM
const FOCAL = RIM * ABOVE_RIM / 1.5 / FINAL_DIST

// how far the lid opens: past flat, tilted away until its far edge is as narrow as the board's lid
const LID_FAR_HALF = -LID_PLATE[0][0] / UNIT - 0.12
const LID_OPEN = Math.PI - Math.asin((ABOVE_RIM - 1.5 * FOCAL * FINAL_DIST / LID_FAR_HALF) / 3)

interface Pose {
  /** Camera around the cube (radians from the near side towards the right) and above it (0 level, π/2 overhead). */
  az: number
  el: number
  dist: number
  /** How far the lid has opened, in radians. */
  lid: number
  /** Screen offset in board units, to centre the cube in the board's box before it becomes the board. */
  lift: number
  /** 0 the projected cube, 1 the board's own shapes. */
  morph: number
}

const deg = (d: number) => d * Math.PI / 180
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const phase = (t: number, from: number, to: number) => easeInOut(Math.min(1, Math.max(0, (t - from) / (to - from))))

export type OpeningVersion = 'full' | 'short'

export interface Opening {
  /** How long the version lasts. */
  ms: number
  /** Letters of "Tada" already shown when it starts. */
  typed: number
  /** When each further letter starts to type in, in order. */
  beats: readonly number[]
}

// The title is "Cube" while it is a closed cube, then "Tada" types in front of it in two beats: "Ta" as the lid swings
// open and "da" as the board lands. The short version starts on "Tacube" (no beat for letters never typed), and its
// "da" sits the same distance before the end as the full one's (500 and 280 ms).
export const OPENINGS: Readonly<Record<OpeningVersion, Opening>> = {
  full: { ms: 6400, typed: 0, beats: [3300, 3520, 5900, 6120] },
  short: { ms: 1500, typed: 2, beats: [1000, 1220] },
}

// not a slice of the full timeline (there the dive overlaps the lid opening, here it is faster), but the same camera,
// end pose and morph
function poseAt(ms: number, version: OpeningVersion): Pose {
  ms = Math.min(OPENINGS[version].ms, Math.max(0, ms))
  if (version === 'short') {
    const dive = phase(ms, 0, 700)
    return { az: 0, el: deg(90), dist: lerp(9, FINAL_DIST, dive), lid: LID_OPEN, lift: lerp(-1.1, 0, dive), morph: phase(ms, 700, 1500) }
  }
  const spin = phase(ms, 0, 2300), rise = phase(ms, 2100, 3400), open = phase(ms, 3300, 4600)
  const dive = phase(ms, 4300, 5600), morph = phase(ms, 5600, 6400)
  return {
    az: lerp(lerp(deg(-160), deg(28), spin), 0, rise),
    el: lerp(lerp(deg(20), deg(30), spin), deg(90), rise),
    dist: lerp(lerp(10, 9, rise), FINAL_DIST, dive),
    lid: LID_OPEN * open,
    lift: lerp(-1.1, 0, dive),
    morph,
  }
}

const FINAL: Pose = { az: 0, el: deg(90), dist: FINAL_DIST, lid: LID_OPEN, lift: 0, morph: 1 }

// the lid turns on its hinge, the far top edge (y = z = -1.5), its free edge rising towards you and over
const HINGE: V3 = [0, -1.5, -1.5]
function swing(p: V3, angle: number, isPoint = true): V3 {
  const [x, y, z] = isPoint ? add(p, mul(HINGE, -1)) : p
  const c = Math.cos(angle), s = Math.sin(angle)
  const q: V3 = [x, y * c - z * s, y * s + z * c]
  return isPoint ? add(q, HINGE) : q
}

interface Face3 {
  normal: V3
  centre: V3
  body: V3[]
  stickers: { slot: number; corners: V3[] }[]
}

// corners of a square around `centre` on the face with normal axis k, in a fixed turn order
function square(centre: V3, k: number, half: number): V3[] {
  const t1 = unit((k + 1) % 3), t2 = unit((k + 2) % 3)
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add(centre, add(mul(t1, a * half), mul(t2, b * half))))
}

function faces(view: View, lid: number): Face3[] {
  const byNormal = new Map<string, Face3>()
  for (const slot of SLOTS) {
    const n = toBoard(view, slot.normal), p = toBoard(view, slot.pos), k = n.findIndex(c => c !== 0)
    const key = n.join()
    if (!byNormal.has(key))
      byNormal.set(key, { normal: n, centre: mul(n, 1.5), body: square(mul(n, 1.5), k, 1.5), stickers: [] })
    byNormal.get(key)!.stickers.push({ slot: slot.index, corners: square(add(p, mul(n, 0.5)), k, 0.45) })
  }
  const all = [...byNormal.values()]
  const top = all.find(f => f.normal[1] === -1)!
  top.normal = swing(top.normal, lid, false)
  top.centre = swing(top.centre, lid)
  top.body = top.body.map(p => swing(p, lid))
  for (const s of top.stickers) s.corners = s.corners.map(p => swing(p, lid))
  return all
}

function camera({ az, el, dist, lift }: Pose) {
  const back: V3 = [Math.sin(az) * Math.cos(el), -Math.sin(el), Math.cos(az) * Math.cos(el)]
  const right: V3 = [Math.cos(az), 0, -Math.sin(az)]
  const up = cross(right, back), eye = mul(back, dist), f = FOCAL * dist
  const depth = (p: V3) => Math.max(0.05, -dot(add(p, mul(eye, -1)), back))
  const project = (p: V3): Point => {
    const q = add(p, mul(eye, -1)), d = depth(p)
    return [f * dot(q, right) / d * UNIT, (-f * dot(q, up) / d + lift) * UNIT]
  }
  return { back, depth, project }
}

// for each corner of each sticker as the board draws it, the corner of the projected sticker it grows from at the
// end of the opening, so the morph moves every corner a short way
const corners = new Map<string, number[][]>()
function cornerMatch(view: View): number[][] {
  const key = view.flat().join()
  if (!corners.has(key)) {
    const { project } = camera(FINAL), board = placements(view), match: number[][] = []
    for (const face of faces(view, FINAL.lid))
      for (const s of face.stickers) {
        const ours = s.corners.map(project)
        // the same turn of corners, starting from whichever corner fits best, in either direction
        const theirs = board[s.slot].points, orders = [0, 1, 2, 3].flatMap(k => [
          theirs.map((_, i) => (k + i) % 4), theirs.map((_, i) => (k - i + 4) % 4)])
        const cost = (order: number[]) =>
          order.reduce((a, j, i) => a + Math.hypot(ours[j][0] - theirs[i][0], ours[j][1] - theirs[i][1]), 0)
        match[s.slot] = orders.reduce((best, o) => cost(o) < cost(best) ? o : best)
      }
    corners.set(key, match)
  }
  return corners.get(key)!
}

// light from above, a little from the front and right; a face is lit on both sides, as the walls are seen from inside
const LIGHT: V3 = (() => { const l: V3 = [0.3, -1, 0.5]; return mul(l, 1 / Math.hypot(...l)) })()

export interface Shape {
  key: string
  points: Polygon
  fill: string
  /** Black laid over it: light falling off as it turns away, then the board's own shading of deeper rows. */
  shade: number
  opacity: number
}

export interface Frame { shapes: Shape[]; plates: number }

/** Everything to draw at `ms` into the given version, back to front, and how far the plates have faded in. */
export function frameAt(state: CubeState, view: View, ms: number, version: OpeningVersion): Frame {
  const pose = poseAt(ms, version), { depth, project } = camera(pose)
  const board = placements(view), match = cornerMatch(view)
  const shapes: Shape[] = []
  const sorted = faces(view, pose.lid).sort((a, b) => depth(b.centre) - depth(a.centre))
  for (const face of sorted) {
    const light = 0.4 * (1 - Math.abs(dot(face.normal, LIGHT)))
    shapes.push({ key: 'body' + face.normal.join(), points: face.body.map(project), fill: '#0b0b0d', shade: 0, opacity: 1 - pose.morph })
    for (const s of face.stickers) {
      const ours = s.corners.map(project), target = board[s.slot]
      const points = target.points.map((p, i): Point => {
        const o = ours[match[s.slot][i]]
        return [lerp(o[0], p[0], pose.morph), lerp(o[1], p[1], pose.morph)]
      })
      const shade = lerp(light, Math.max(0, target.depth) * 0.05, pose.morph)
      shapes.push({ key: 's' + s.slot, points, fill: COLOURS[faceOf(state[s.slot])], shade, opacity: 1 })
    }
  }
  return { shapes, plates: pose.morph }
}

/** How many letters of "Tada" show at `ms` into the given version (0–4). */
export function typedAt(version: OpeningVersion, ms: number): number {
  const { typed, beats } = OPENINGS[version]
  return typed + beats.filter(at => ms >= at).length
}

/** One letter of "Tada" in the title. */
export interface TitleLetter {
  /** The letter itself. */
  char: string
  /** Its place in "Tada" (0–3): a stable key, so a letter already shown is never re-created (and never re-animated). */
  key: number
  /** True if it types in during this version (animates in); false if it is there from the start (the short's "Ta"). */
  types: boolean
}

/** The title at a moment of the opening: the letters of "Tada" shown so far, then the rest of the word. */
export interface Title {
  letters: readonly TitleLetter[]
  /** "Cube" while no letter is shown, "cube" from the T on. */
  word: 'Cube' | 'cube'
}

/** The title at `ms` into the given version; "Tadacube" from the last beat on. See 03-title-types-in.md. */
export function titleAt(version: OpeningVersion, ms: number): Title {
  const n = typedAt(version, ms), { typed } = OPENINGS[version]
  const letters = [...'Tada'].slice(0, n).map((char, key): TitleLetter => ({ char, key, types: key >= typed }))
  return { letters, word: n ? 'cube' : 'Cube' }
}
