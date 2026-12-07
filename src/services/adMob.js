import { Capacitor } from '@capacitor/core'
import {
  AdMob,
  AdmobConsentStatus,
  InterstitialAdPluginEvents,
  MaxAdContentRating,
} from '@capacitor-community/admob'
import { decideOnInfoClose } from '../utils/interstitialPolicy.js'

// 광고는 전면 광고 하나뿐이다. 하단 배너는 시트 손잡이·목록 바로 아래라 오탭 위험이 커서 없앴다.
// 운영 전면 광고 단위 ID 가 비어 있으면 실광고 빌드에서는 광고가 아예 나오지 않는다.
const TEST_INTERSTITIAL_ID = 'ca-app-pub-3940256099942544/1033173712'
const PRODUCTION_INTERSTITIAL_ID = 'ca-app-pub-9017259597860535/9451706269'
const isAndroidApp = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
const liveAdsEnabled = import.meta.env.VITE_ADMOB_LIVE !== 'false'
const testAdsEnabled = import.meta.env.DEV || import.meta.env.VITE_ADMOB_TEST === 'true'
const configuredInterstitialId = import.meta.env.VITE_ADMOB_INTERSTITIAL_ID?.trim() || PRODUCTION_INTERSTITIAL_ID
const interstitialId = testAdsEnabled || !liveAdsEnabled ? TEST_INTERSTITIAL_ID : configuredInterstitialId
// 광고 재개 (2026-12-04). 2026-11-03 ~ 12-04 동안 AdMob 계정이 무효 트래픽으로 정지돼
// 광고 요청 자체를 끊어 뒀다. 12-04 에 AdSense 폴리시 센터가 "No current issues" 로 바뀌고
// AdMob 콘솔도 리다이렉트 없이 열리는 것을 확인한 뒤 되살렸다(UMP 동의 메시지 1건 활성 확인).
// ⚠️ 추가 위반이면 영구 정지다. 실광고 빌드에서 광고를 절대 탭하지 말 것 — 테스터에게도 같은 안내가 필요하다.
// 이 앱은 프로덕션 전용이라 실 ID 를 쓴다. 테스트 트랙 앱은 광고를 아예 띄우지 않는 것이 규칙이다.
const ADS_ENABLED = true
const adsEnabled = ADS_ENABLED && (testAdsEnabled || liveAdsEnabled) && Boolean(interstitialId)
export const ADMOB_STATUS_EVENT = 'share-toilet:admob-status'

// 불러온 전면 광고는 1시간 뒤 만료된다. 여유를 두고 50분까지만 쓴다.
const INTERSTITIAL_MAX_AGE_MS = 50 * 60 * 1000
// 닫기 탭 직후 화면에 손이 닿지 않은 채 이만큼 지나야 띄운다(더블탭·연타가 광고에 닿는 것을 막는다).
const QUIET_BEFORE_SHOW_MS = 800
const LAST_INTERSTITIAL_KEY = 'share-toilet-last-interstitial-at'
const LAUNCH_COUNT_KEY = 'share-toilet-launch-count'

let initialized = false
let adsReady = false

const emitAdMobStatus = (stage, message, level = 'info', details = {}) => {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(ADMOB_STATUS_EVENT, {
    detail: {
      stage,
      message,
      level,
      timestamp: new Date().toISOString(),
      ...details,
    },
  }))
}

const describeError = (error) => {
  if (!error) return '알 수 없는 오류'
  const code = error.code != null ? `코드 ${error.code}: ` : ''
  return `${code}${error.message || String(error)}`
}

const readStoredNumber = (key) => {
  try {
    return Number(localStorage.getItem(key)) || 0
  } catch {
    return 0
  }
}

const storeNumber = (key, value) => {
  try {
    localStorage.setItem(key, String(value))
  } catch {
    // 저장 실패 시에도 세션당 1회 제한은 메모리 값으로 지켜진다.
  }
}

// 설치 후 첫 실행에서는 전면 광고를 띄우지 않는다.
const launchCount = readStoredNumber(LAUNCH_COUNT_KEY) + 1
if (isAndroidApp()) storeNumber(LAUNCH_COUNT_KEY, launchCount)
const isFirstLaunch = launchCount <= 1

const sessionStartedAt = Date.now()
let closeCount = 0
let voteDone = false
let shownThisSession = 0
let interstitialLoadedAt = 0
let interstitialLoading = false
let interstitialShowing = false
let showPending = false

const interstitialIsFresh = () =>
  interstitialLoadedAt > 0 && Date.now() - interstitialLoadedAt < INTERSTITIAL_MAX_AGE_MS

export const initializeAdMob = async () => {
  if (!isAndroidApp()) {
    emitAdMobStatus('unsupported', '웹 환경에서는 AdMob을 실행하지 않습니다.', 'muted')
    return
  }
  if (initialized) {
    emitAdMobStatus('ready', 'AdMob이 이미 초기화되어 있습니다.', 'success')
    return
  }
  if (!adsEnabled) {
    emitAdMobStatus('disabled', '광고가 비활성화되어 있습니다(전면 광고 단위 ID 없음 포함).', 'warning')
    return
  }

  try {
    emitAdMobStatus('initializing', 'AdMob SDK 초기화 중…')
    await AdMob.initialize({
      initializeForTesting: testAdsEnabled,
      maxAdContentRating: MaxAdContentRating.General,
    })
    initialized = true
    emitAdMobStatus('initialized', `AdMob SDK 초기화 완료 · ${testAdsEnabled ? '테스트 광고' : '운영 광고'}`)

    // 동의 메시지가 설정되지 않은 계정에서는 requestConsentInfo()가 예외를 던진다.
    // 동의 조회 실패가 광고 자체를 막지 않도록 분리해서 처리한다.
    let consentInfo = null
    try {
      emitAdMobStatus('consent-check', '광고 동의 상태 확인 중…')
      consentInfo = await AdMob.requestConsentInfo()
      emitAdMobStatus('consent-status', `광고 동의 상태: ${consentInfo.status}`)
      if (consentInfo.isConsentFormAvailable && consentInfo.status === AdmobConsentStatus.REQUIRED) {
        emitAdMobStatus('consent-form', '광고 동의 화면 표시 중…')
        consentInfo = await AdMob.showConsentForm()
        emitAdMobStatus('consent-result', `광고 동의 결과: ${consentInfo.status}`)
      }
    } catch (error) {
      emitAdMobStatus('consent-skipped', `광고 동의 조회 실패 · 광고 요청은 계속합니다 · ${describeError(error)}`, 'warning')
    }

    if (consentInfo && consentInfo.status === AdmobConsentStatus.REQUIRED) {
      emitAdMobStatus('consent-required', '광고 동의가 완료되지 않아 광고 요청을 중단했습니다.', 'warning')
      return
    }

    await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
      interstitialShowing = false
      emitAdMobStatus('interstitial-dismissed', '전면 광고 닫힘', 'success')
    })
    await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, (error) => {
      interstitialShowing = false
      emitAdMobStatus('interstitial-show-failed', `전면 광고 표시 실패 · ${describeError(error)}`, 'error')
    })

    adsReady = true
    emitAdMobStatus('ready', '전면 광고 준비 완료 · 정보창을 닫을 때만 드물게 노출', 'success')
  } catch (error) {
    emitAdMobStatus('error', `AdMob 처리 실패 · ${describeError(error)}`, 'error')
  }
}

// 실패해도 바로 다시 요청하지 않는다. 다음 차례에 한 번 더 시도할 뿐이다.
const loadInterstitial = async () => {
  if (interstitialLoading || interstitialIsFresh()) return
  interstitialLoading = true
  try {
    await AdMob.prepareInterstitial({ adId: interstitialId, isTesting: testAdsEnabled })
    interstitialLoadedAt = Date.now()
    emitAdMobStatus('interstitial-loaded', '전면 광고 로드 성공', 'success')
  } catch (error) {
    interstitialLoadedAt = 0
    emitAdMobStatus('interstitial-failed', `전면 광고 로드 실패 · ${describeError(error)}`, 'error')
  } finally {
    interstitialLoading = false
  }
}

const decide = () => decideOnInfoClose({
  now: Date.now(),
  closeCount,
  voteDone,
  sessionStartedAt,
  lastShownAt: readStoredNumber(LAST_INTERSTITIAL_KEY),
  shownThisSession,
  isFirstLaunch,
  adFresh: interstitialIsFresh(),
})

// 닫기 탭 뒤 잠깐 기다렸다가, 그 사이 화면을 다시 건드리지 않았을 때만 띄운다.
const showWhenQuiet = () => {
  if (showPending) return
  showPending = true

  let touched = false
  const onTouch = () => { touched = true }
  window.addEventListener('pointerdown', onTouch, { capture: true, once: true })

  window.setTimeout(async () => {
    window.removeEventListener('pointerdown', onTouch, { capture: true })
    showPending = false
    // 건드렸거나 앱이 뒤로 갔으면 이번은 건너뛴다. 차례는 유지되어 다음 닫기에서 다시 시도한다.
    if (touched || document.hidden || interstitialShowing || decide() !== 'show') return

    closeCount = 0
    voteDone = false
    shownThisSession += 1
    interstitialLoadedAt = 0
    interstitialShowing = true
    storeNumber(LAST_INTERSTITIAL_KEY, Date.now())
    try {
      await AdMob.showInterstitial()
      emitAdMobStatus('interstitial-shown', '전면 광고 표시', 'success')
    } catch (error) {
      interstitialShowing = false
      emitAdMobStatus('interstitial-show-failed', `전면 광고 표시 실패 · ${describeError(error)}`, 'error')
    }
  }, QUIET_BEFORE_SHOW_MS)
}

// '사용가능' 투표는 용무가 끝났다는 신호다. 다음 정보창 닫기에서 광고 차례가 온다.
// 잠김·사용못함 등은 아직 다른 화장실을 찾아야 하는 상황이라 차례로 치지 않는다.
export const noteStatusVote = (status) => {
  if (!adsReady) return
  voteDone = status === 'available'
  if (voteDone && decide() === 'preload') void loadInterstitial()
}

// 열려 있던 정보창을 사용자가 닫았을 때 호출한다. 전면 광고의 유일한 노출 시점이다.
export const onInfoWindowClosed = () => {
  if (!adsReady || interstitialShowing) return

  closeCount += 1
  const action = decide()
  if (action === 'preload') void loadInterstitial()
  else if (action === 'show') showWhenQuiet()
}
