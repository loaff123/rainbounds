// Independent small-instance check. Run with node oracle.mjs.
import assert from 'node:assert/strict'
import {solve, witness} from './engine.mjs'

// Look left and right from each position, independent of any block formula.
function lengths(rain, t) {
  return rain.map((x, day) => {
    if (x >= t) return 0
    let a = day, b = day
    while (a && rain[a - 1] < t) a--
    while (b + 1 < rain.length && rain[b + 1] < t) b++
    return b - a + 1
  })
}

function enumerate({blocks, t, cap}) {
  const days = blocks.reduce((n, b) => n + b.n, 0)
  const possible = Array(days).fill(0)
  const rain = []
  let lo = Infinity, hi = 0, assignments = 0

  function visit(i, left, remaining) {
    if (!left) {
      if (remaining !== null && remaining !== 0) return
      if (++i < blocks.length) {
        visit(i, blocks[i].n, blocks[i].total)
        return
      }
      const spans = lengths(rain, t)
      const longest = Math.max(...spans)
      lo = Math.min(lo, longest)
      hi = Math.max(hi, longest)
      for (let j = 0; j < days; j++) possible[j] = Math.max(possible[j], spans[j])
      assignments++
      return
    }
    // Unknown and unbounded only: t represents all wet amounts.
    // In a known block visit every ordered integer composition of its total.
    const max = remaining === null ? cap ?? t : Math.min(remaining, cap ?? Infinity)
    const min = left === 1 && remaining !== null ? remaining : 0
    for (let x = min; x <= max; x++) {
      rain.push(x)
      visit(i, left - 1, remaining === null ? null : remaining - x)
      rain.pop()
    }
  }
  visit(0, blocks[0].n, blocks[0].total)
  assert(assignments > 0, 'fixture must be feasible')
  return {lo, hi, possible, assignments}
}

function inspect({blocks, t, cap}, rain, target, index = null) {
  let offset = 0
  for (const {n, total} of blocks) {
    let sum = 0
    for (let i = 0; i < n; i++) {
      const x = rain[offset++]
      assert(Number.isSafeInteger(x) && x >= 0, 'invalid amount')
      assert(cap === null || x <= cap, 'daily cap')
      sum += x
    }
    if (total !== null) assert.equal(sum, total, 'block total')
  }
  assert.equal(rain.length, offset, 'calendar length')
  const spans = lengths(Array.from(rain), t)
  assert.equal(index === null ? Math.max(...spans) : spans[index], target, 'wrong dry span')
}

const seed = 271828183
let state = seed
function roll(n) {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0
  return Math.floor(state * n / 4294967296)
}
const fixture = (t, cap, ...pairs) => ({
  t, cap, blocks: pairs.map(([n, total]) => ({n, total}))
})
const fixed = [
  fixture(1, null, [1, 0]),
  fixture(10, null, [1, 10]),
  fixture(10, 10, [1, 9], [1, 10], [1, 9]),
  fixture(2, 3, [3, 4]),
  fixture(3, 2, [2, 4], [3, null], [2, 0]),
  fixture(3, 3, [3, 9], [2, 6]),
  fixture(3, null, [3, 6], [2, 0], [2, 5]),
  fixture(1, null, [3, null], [1, 1], [4, null]),
  fixture(2, 4, [2, 0], [4, 9], [3, 0]),
  fixture(2, 4, [3, 7], [4, 4], [2, 5]),
  fixture(4, 5, [1, 4], [4, null], [1, 4]),
  fixture(5, null, [4, 0], [3, 14], [2, 0])
]
function randomCase() {
  const cap = roll(3) === 0 ? null : 1 + roll(4)
  const t = 1 + roll(4)
  const blocks = []
  for (let left = 1 + roll(7); left > 0;) {
    const n = 1 + roll(Math.min(4, left))
    const total = roll(4) === 0 ? null : roll((cap === null ? 7 : n * cap) + 1)
    blocks.push({n, total})
    left -= n
  }
  return {blocks, t, cap}
}

// Make sure the checker rejects plausible but wrong certificates.
assert.throws(() => inspect(fixed[3], [0, 1, 2], 2), /block total/)
assert.throws(() => inspect(fixed[3], [4, 0, 0], 2), /daily cap/)
assert.throws(() => inspect(fixed[3], [1, 2, 1], 2, 0), /wrong dry span/)
assert.throws(() => inspect(fixed[1], [10], 1), /wrong dry span/)

const random = 2048
const stats = {seed, fixed: fixed.length, random, assignments: 0, dayChecks: 0,
  nonUniqueBounds: 0, mutantsRejected: 4}
for (let i = 0; i < fixed.length + random; i++) {
  const input = fixed[i] ?? randomCase()
  const {blocks, t, cap} = input
  try {
    const ref = enumerate(input)
    const result = solve(blocks, t, cap)
    assert.equal(result.lo, ref.lo)
    assert.equal(result.hi, ref.hi)
    assert.deepEqual(Array.from(result.possible), ref.possible)
    inspect(input, result.low, ref.lo)
    inspect(input, result.high, ref.hi)
    for (const [day, span] of ref.possible.entries()) {
      inspect(input, witness(blocks, t, cap, day), span, day)
      stats.dayChecks++
    }
    stats.assignments += ref.assignments
    if (ref.lo !== ref.hi) stats.nonUniqueBounds++
  } catch (err) {
    console.error(JSON.stringify({seed, i, input}))
    throw err
  }
}
console.log(JSON.stringify(stats))
