import test from 'node:test'
import assert from 'node:assert/strict'
import { decideOnInfoClose, INTERSTITIAL_RULES } from '../src/utils/interstitialPolicy.js'

const MIN = 60 * 1000
const base = {
  now: 100 * MIN,
  closeCount: 3,
  voteDone: false,
  sessionStartedAt: 95 * MIN,
  lastShownAt: 0,
  shownThisSession: 0,
  isFirstLaunch: false,
  adFresh: true,
}
const decide = (overrides) => decideOnInfoClose({ ...base, ...overrides })

test('정보창 닫기 3회째에 노출한다', () => {
  assert.equal(decide({ closeCount: 1 }), 'skip')
  assert.equal(decide({ closeCount: 2 }), 'preload')
  assert.equal(decide({ closeCount: 3 }), 'show')
})

test("'사용가능' 투표 뒤에는 첫 닫기에서 노출한다", () => {
  assert.equal(decide({ closeCount: 1, voteDone: true }), 'show')
})

test('설치 후 첫 실행에서는 노출하지 않는다', () => {
  assert.equal(decide({ isFirstLaunch: true }), 'skip')
})

test('세션당 한 번만 노출한다', () => {
  assert.equal(decide({ shownThisSession: INTERSTITIAL_RULES.maxPerSession }), 'skip')
})

test('마지막 노출 후 10분 안에는 노출하지 않는다', () => {
  assert.equal(decide({ lastShownAt: base.now - 9 * MIN }), 'skip')
  assert.equal(decide({ lastShownAt: base.now - 10 * MIN }), 'show')
})

test('앱을 켠 뒤 1분 안에는 노출하지 않는다', () => {
  assert.equal(decide({ sessionStartedAt: base.now - 30 * 1000 }), 'skip')
})

test('불러 둔 광고가 없으면 노출 대신 불러 둔다', () => {
  assert.equal(decide({ adFresh: false }), 'preload')
})
