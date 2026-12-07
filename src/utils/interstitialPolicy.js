// 전면 광고 노출 규칙. 급하게 화장실을 찾는 중에는 광고가 끼어들지 않게 하는 것이 목적이다.
// - 노출 시점은 "정보창을 닫은 순간" 하나뿐이다.
// - '사용가능' 투표(용무가 끝났다는 신호) 뒤의 닫기, 또는 닫기 3회째에 차례가 온다.
export const INTERSTITIAL_RULES = {
  closesPerAd: 3,
  sessionWarmupMs: 60 * 1000, // 앱을 켠 직후 1분은 띄우지 않는다
  cooldownMs: 10 * 60 * 1000, // 마지막 노출 후 10분
  maxPerSession: 1,
}

// 반환값: 'skip'(아무것도 안 함) | 'preload'(미리 불러 두기) | 'show'(지금 노출)
export const decideOnInfoClose = ({
  now,
  closeCount, // 이번 닫기를 포함한 누적 횟수
  voteDone,
  sessionStartedAt,
  lastShownAt,
  shownThisSession,
  isFirstLaunch,
  adFresh,
}, rules = INTERSTITIAL_RULES) => {
  if (isFirstLaunch || shownThisSession >= rules.maxPerSession) return 'skip'
  if (now - lastShownAt < rules.cooldownMs) return 'skip'

  const due = voteDone || closeCount >= rules.closesPerAd
  if (!due) return closeCount >= rules.closesPerAd - 1 ? 'preload' : 'skip'

  if (!adFresh) return 'preload'
  if (now - sessionStartedAt < rules.sessionWarmupMs) return 'skip'
  return 'show'
}
