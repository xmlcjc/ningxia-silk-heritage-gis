import test from 'node:test'
import assert from 'node:assert/strict'

import { distanceToLineKm } from '../src/utils/distanceToLineKm.js'

// 球半径 6371.0088 km 时，1° 球面对应距离约 111.1950802335 km。
const KM_PER_DEGREE = 111.1950802335
const TOLERANCE_KM = 1e-6

function assertCloseKm(actual, expected, message, tolerance = TOLERANCE_KM) {
  assert.ok(Number.isFinite(actual), `${message}：期望有限数值，实际得到 ${actual}`)
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message}：期望 ${expected} km，实际得到 ${actual} km`
  )
}

test('赤道正东 1° 的距离约等于 111.195 公里', () => {
  const distance = distanceToLineKm([0, 0], [[1, 0], [1, 0]])
  assertCloseKm(distance, KM_PER_DEGREE, '赤道正东 1°')
})

test('中纬度经度按纬度余弦缩放：45° 纬线上 1° 仅为赤道的 cos45', () => {
  const equator = distanceToLineKm([0, 0], [[1, 0], [1, 0]])
  const midLatitude = distanceToLineKm([0, 45], [[1, 45], [1, 45]])
  assertCloseKm(midLatitude, KM_PER_DEGREE * Math.SQRT1_2, '45° 纬线正东 1°')
  assert.ok(
    Math.abs(midLatitude / equator - Math.SQRT1_2) < 1e-9,
    `经度缩放比例应为 cos45，实际为 ${midLatitude / equator}`
  )
  assert.ok(midLatitude < equator, '中纬度相同经度跨度的距离应小于赤道')
})

test('中纬度经度按纬度余弦缩放：30° 纬线上 1° 为赤道的 cos30', () => {
  const distance = distanceToLineKm([0, 30], [[1, 30], [1, 30]])
  assertCloseKm(distance, KM_PER_DEGREE * Math.cos(Math.PI / 6), '30° 纬线正东 1°')
})

test('局部等距圆柱以待测点为原点，经度缩放采用待测点纬度作为标准纬线', () => {
  // 待测点在赤道，折线位于 60° 纬线，最近点为顶点 [1, 60]：横向 1°、纵向 60°。
  const distance = distanceToLineKm([0, 0], [[1, 60], [2, 60]])
  assertCloseKm(distance, KM_PER_DEGREE * Math.sqrt(3601), '跨纬度折线最近点距离')
})

test('垂足落在线段中段时取垂直距离而不是端点距离', () => {
  const distance = distanceToLineKm([0, 0.5], [[-1, 0], [1, 0]])
  assertCloseKm(distance, KM_PER_DEGREE * 0.5, '中段垂足距离')
})

test('斜向线段的垂足落在线段内部时按垂足投影计算', () => {
  const distance = distanceToLineKm([0, 0], [[0, 1], [2, 0]])
  assertCloseKm(distance, KM_PER_DEGREE * Math.sqrt(0.8), '内部垂足距离')
})

test('最近点落在起点端点时使用该端点距离', () => {
  const distance = distanceToLineKm([0, 0], [[1, 1], [2, 2]])
  assertCloseKm(distance, KM_PER_DEGREE * Math.SQRT2, '起点端点距离')
})

test('最近点落在折线末端顶点时使用该顶点距离', () => {
  const distance = distanceToLineKm([3, 3], [[0, 0], [1, 1]])
  assertCloseKm(distance, KM_PER_DEGREE * 2 * Math.hypot(Math.cos(3 * Math.PI / 180), 1), '末端顶点距离')
})

test('退化线段（两个顶点重合）按点到该顶点的距离计算', () => {
  const distance = distanceToLineKm([0, 0], [[1, 1], [1, 1]])
  assertCloseKm(distance, KM_PER_DEGREE * Math.SQRT2, '退化线段距离')
})

test('待测点与折线顶点重合时距离为零', () => {
  assertCloseKm(distanceToLineKm([0, 0], [[0, 0], [1, 1]]), 0, '与起点顶点重合', 1e-9)
  assertCloseKm(distanceToLineKm([10, 20], [[10, 20], [11, 21]]), 0, '与任意顶点重合', 1e-9)
})

test('待测点与折线共线且落在线段内部时距离为零', () => {
  assertCloseKm(distanceToLineKm([0, 0], [[-1, -1], [1, 1]]), 0, '共线重合距离', 1e-9)
})

test('多段折线取各线段距离中的最小值', () => {
  const line = [[-2, 5], [-2, -1], [2, -1], [2, 5]]
  const distance = distanceToLineKm([0, 0], line)
  assertCloseKm(distance, KM_PER_DEGREE, '多段折线最小距离')
  const firstSegment = distanceToLineKm([0, 0], [line[0], line[1]])
  const lastSegment = distanceToLineKm([0, 0], [line[2], line[3]])
  assert.ok(
    distance < firstSegment && distance < lastSegment,
    `最小距离应来自中间线段，实际 ${distance}，首段 ${firstSegment}，末段 ${lastSegment}`
  )
})

test('含重复顶点的多段折线仍能取到正确的最小距离', () => {
  const line = [[-2, 5], [-2, -1], [-2, -1], [2, -1], [2, 5]]
  const distance = distanceToLineKm([0, 0], line)
  assertCloseKm(distance, KM_PER_DEGREE, '含重复顶点的最小距离')
})

test('折线顶点顺序反转不影响最小距离', () => {
  const line = [[-2, 5], [-2, -1], [2, -1], [2, 5]]
  const reversed = distanceToLineKm([0, 0], [...line].reverse())
  assertCloseKm(reversed, KM_PER_DEGREE, '反序折线最小距离')
})

test('空折线应抛出错误', () => {
  assert.throws(() => distanceToLineKm([0, 0], []))
})

test('非有限数值坐标应抛出错误', () => {
  assert.throws(() => distanceToLineKm([0, 0], [[1, 1], [2, Number.NaN]]))
  assert.throws(() => distanceToLineKm([Number.NaN, 0], [[1, 1], [2, 2]]))
  assert.throws(() => distanceToLineKm([0, 0], [[1, 1], [2, Number.POSITIVE_INFINITY]]))
})

test('纬度超出 -90 至 90 的非法坐标应抛出错误', () => {
  assert.throws(() => distanceToLineKm([0, 0], [[1, 1], [2, 91]]))
  assert.throws(() => distanceToLineKm([0, 95], [[1, 1], [2, 2]]))
})

test('结构非法的点或折线应抛出错误', () => {
  assert.throws(() => distanceToLineKm([0], [[1, 1], [2, 2]]))
  assert.throws(() => distanceToLineKm([0, 0], [[1, 1], 'x']))
})

test('单个顶点按端点计算', () => {
  assertCloseKm(distanceToLineKm([0, 0], [[0, 1]]), KM_PER_DEGREE, '单顶点')
})

test('经度超出范围时抛出错误', () => {
  assert.throws(() => distanceToLineKm([181, 0], [[0, 0]]), RangeError)
})
