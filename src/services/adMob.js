import { Capacitor } from '@capacitor/core'
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  MaxAdContentRating,
} from '@capacitor-community/admob'

// 플랫폼마다 AdMob 앱·광고 단위가 따로다. iOS 앱 ID(ca-app-pub-9017259597860535~3835688558)는
// ios/App/App/Info.plist 의 GADApplicationIdentifier 에 들어 있다.
const BANNER_IDS = {
  android: {
    test: 'ca-app-pub-3940256099942544/6300978111',
    production: 'ca-app-pub-9017259597860535/1002068317',
  },
  ios: {
    test: 'ca-app-pub-3940256099942544/2934735716',
    production: 'ca-app-pub-9017259597860535/6381960848',
  },
}
const RESERVED_BANNER_HEIGHT = 60
const platform = Capacitor.getPlatform()
const platformBannerIds = BANNER_IDS[platform]
const isAdPlatform = () => Capacitor.isNativePlatform() && Boolean(platformBannerIds)
const liveAdsEnabled = import.meta.env.VITE_ADMOB_LIVE !== 'false'
const testAdsEnabled = import.meta.env.DEV || import.meta.env.VITE_ADMOB_TEST === 'true'
// VITE_ADMOB_BANNER_ID 는 Android 광고 단위 덮어쓰기용이다. iOS 는 VITE_ADMOB_IOS_BANNER_ID 를 쓴다.
const bannerIdOverride = platform === 'ios'
  ? import.meta.env.VITE_ADMOB_IOS_BANNER_ID
  : import.meta.env.VITE_ADMOB_BANNER_ID
const configuredBannerId = bannerIdOverride || platformBannerIds?.production
const bannerId = liveAdsEnabled ? configuredBannerId : platformBannerIds?.test
// 광고 재개 (2026-12-04). 2026-11-03 ~ 12-04 동안 AdMob 계정이 무효 트래픽으로 정지돼
// 광고 요청 자체를 끊어 뒀다. 12-04 에 AdSense 폴리시 센터가 "No current issues" 로 바뀌고
// AdMob 콘솔도 리다이렉트 없이 열리는 것을 확인한 뒤 되살렸다(UMP 동의 메시지 1건 활성 확인).
// ⚠️ 추가 위반이면 영구 정지다. 실광고 빌드에서 광고를 절대 탭하지 말 것 — 테스터에게도 같은 안내가 필요하다.
// 이 앱은 프로덕션 전용이라 실 ID 를 쓴다. 테스트 트랙 앱은 광고를 아예 띄우지 않는 것이 규칙이다.
const ADS_ENABLED = true
const adsEnabled = ADS_ENABLED && (testAdsEnabled || (liveAdsEnabled && Boolean(configuredBannerId)))
export const ADMOB_STATUS_EVENT = 'share-toilet:admob-status'

let initialized = false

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

// 제스처 바(홈 인디케이터) 높이. viewport-fit=cover 가 있어야 값이 잡힌다.
const readBottomInset = () => {
  const probe = document.createElement('div')
  probe.style.cssText =
    'position:fixed;left:0;bottom:0;width:0;height:env(safe-area-inset-bottom,0px);' +
    'visibility:hidden;pointer-events:none'
  document.body.appendChild(probe)
  const inset = Math.round(probe.getBoundingClientRect().height)
  probe.remove()
  return inset
}

let bottomInset = 0

const setBannerSpace = (height = 0) => {
  const total = height > 0 ? height + bottomInset : 0
  document.documentElement.style.setProperty('--admob-banner-height', `${Math.max(0, total)}px`)
}

export const initializeAdMob = async () => {
  if (!isAdPlatform()) {
    emitAdMobStatus('unsupported', '웹 환경에서는 AdMob을 실행하지 않습니다.', 'muted')
    return
  }

  // 광고가 늦게 로드되거나 요청에 실패해도 화면이 배너와 겹치지 않게 한다.
  bottomInset = readBottomInset()
  setBannerSpace(RESERVED_BANNER_HEIGHT)
  if (initialized) {
    emitAdMobStatus('ready', 'AdMob이 이미 초기화되어 있습니다.', 'success')
    return
  }
  if (!adsEnabled) {
    emitAdMobStatus('disabled', '광고가 비활성화되어 있습니다.', 'warning')
    return
  }

  try {
    emitAdMobStatus('initializing', 'AdMob SDK 초기화 중…')
    await AdMob.initialize({
      initializeForTesting: testAdsEnabled,
      maxAdContentRating: MaxAdContentRating.General,
    })
    emitAdMobStatus('initialized', `AdMob SDK 초기화 완료 · ${testAdsEnabled ? '테스트 광고' : '운영 광고'}`)

    // 동의 메시지가 설정되지 않은 계정에서는 requestConsentInfo()가 예외를 던진다.
    // 동의 조회 실패가 배너 노출 자체를 막지 않도록 분리해서 처리한다.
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
      emitAdMobStatus('consent-skipped', `광고 동의 조회 실패 · 배너 요청은 계속합니다 · ${describeError(error)}`, 'warning')
    }

    if (consentInfo && consentInfo.status === AdmobConsentStatus.REQUIRED) {
      emitAdMobStatus('consent-required', '광고 동의가 완료되지 않아 배너 요청을 중단했습니다.', 'warning')
      return
    }

    await AdMob.addListener(BannerAdPluginEvents.SizeChanged, ({ height }) => {
      setBannerSpace(height || RESERVED_BANNER_HEIGHT)
      emitAdMobStatus('banner-size', `배너 표시 영역 확인 · 광고 ${height || RESERVED_BANNER_HEIGHT}px + 안전영역 ${bottomInset}px`, 'success')
    })
    await AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
      emitAdMobStatus('banner-loaded', '배너 광고 로드 성공 · 흔들기 설정 수신 가능', 'success')
    })
    await AdMob.addListener(
      BannerAdPluginEvents.FailedToLoad,
      (error) => {
        setBannerSpace(RESERVED_BANNER_HEIGHT)
        emitAdMobStatus('banner-failed', `배너 광고 로드 실패 · ${describeError(error)}`, 'error')
      },
    )
    // iOS 플러그인은 배너를 safe area 안쪽에 고정하므로 margin 을 더하면 이중으로 뜬다.
    const bannerMargin = platform === 'ios' ? 0 : bottomInset
    emitAdMobStatus('banner-request', `배너 광고 요청 중… · 하단 안전영역 ${bottomInset}px · margin ${bannerMargin}`)
    await AdMob.showBanner({
      adId: bannerId,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: bannerMargin,
      isTesting: testAdsEnabled,
    })
    initialized = true
  } catch (error) {
    setBannerSpace(RESERVED_BANNER_HEIGHT)
    emitAdMobStatus('error', `AdMob 처리 실패 · ${describeError(error)}`, 'error')
  }
}
