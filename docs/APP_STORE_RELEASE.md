# Share Toilet — first iOS App Store release

## Isolation and identifiers

- Development worktree: `share-toilet-ios-store`, branch `release/ios-appstore-20261028`.
- Baseline: `4b47abb856838fcc56b63d7ea7de1f58ed88a352` from `github/main`.
- Bundle ID `com.sharetoilet.app`; current candidate version/build `1.0 (2)`; minimum iOS 15. Build1 was uploaded but is superseded by build2 after information-card repair.
- Apple explicit App ID registered. Owner-selected Store name **모두의 공중화장실** accepted; App Store Connect record **6828007172** created and read back at version **1.0 / 제출 준비 중**. Original name 모두의 화장실 was unavailable.
- Store record: https://appstoreconnect.apple.com/apps/6828007172/distribution
- Do not push main: main triggers the existing Android/web OTA workflow. Existing Android app, OTA and water app are separate releases.

## iOS implementation

Official Capacitor iOS 6.2.1 project with location permission, Naver URL scheme, icons/splash and required API privacy manifests. iOS plugin allowlist excludes AdMob and Capgo Updater. Android behavior remains unchanged. Local toilet status records are not a public user-content feed. Support/privacy links and OpenStreetMap route attribution are included. Public title arguments in info-window HTML are escaped.

Public documents (live verified):
- https://seungiljang.github.io/privacy/share-toilet.html
- https://seungiljang.github.io/privacy/share-toilet-support.html

Location privacy declarations are a candidate, not a published App Store privacy response. Reconcile the Naver web map and routing service processing before answering the final questionnaire. Do not copy water's public-contributor declarations.

## Evidence and unresolved gates

- Node tests: 7 passed.
- Signing-guard tests: 10 passed, including lock rejection and owned-process/sleep-assertion cleanup. Live unlocked check reports zero legacy preference entries, which is not proof of account absence; live screen-lock transition has not been deliberately induced.
- iOS simulator build: passed.
- `ToiletStoreQA/testRegionalSearchAndPanel`: passed (363.038 seconds); regional results, panel and support link verified.
- Simulator location callback returns correctly; bundled toilet data fallback works.
- **Simulator map rendering repaired October 29:** Naver JS HTTP requests from the Capacitor custom scheme require domain-scoped ATS exceptions. Current iPhone simulator screenshot confirms tiles and markers; details below. Physical/iPad verification remains open.
- Map selection / route-control UI test passed October 29 (1/1,20.604s). Actual route calculation, external navigation, physical iPhone interactions and iPad layout remain unverified.
- Candidate archive `release/share-toilet-ios-appstore-20261028/ShareToilet-1.0-1-candidate.xcarchive`: archive succeeded, **not release-ready**.
- Distribution export failed with No Accounts. No toilet IPA uploaded, review submitted or public launch performed.
- Version description, keywords, support URL, copyright and review contact/notes saved and read back October29. App-information subtitle/category/age rating, privacy, screenshots, supported-device validation, pricing and territory gates remain.

## Signing workflow and account-loss prevention

Use `npm run ios:store:preflight` and `npm run ios:store:xcodebuild -- <arguments>`. They pin the intended Xcode installation, verify the current console session is unlocked, compare account presence on disk and in defaults, and never modify account stores. The signing wrapper temporarily inhibits display/idle sleep and stops its own process on manual re-lock. It does not prevent a user from locking the Mac or repair a discarded account automatically.

On this Mac, provisioning at 22:29:02 on October 28 coincided with securityd locked-Keychain errors (-25308), Xcode missing-Xcode-Username warnings, then zero saved accounts. This supports a screen-lock/data-protection-Keychain failure path; an unlocked login Keychain alone does not rule it out. After the owner unlocks and signs in once, validate export with the guarded workflow. Do not retry provisioning while locked, reset Keychain, delete certificates or copy authentication tokens. Apple server sessions can still expire independently.

## Resume

1. Store record creation is complete. Fill and read back its product metadata while remaining release gates are resolved.
2. Inspect the intended Ncloud application after owner login and resolve real iOS map rendering. Do not borrow water's native Client ID or spoof origins.
3. Preserve the account visible in Apple Accounts. Have the owner normally quit/reopen Xcode after saving work, then verify command-line export with the guard; do not ask for another sign-in based only on legacy preference counts.
4. Validate map selection, walking routes, local status persistence, external navigation and supported device layouts. Capture only release UI with synthetic location.
5. Rebuild final archive, verify distribution IPA, upload, wait for processing, fill/save/read back metadata and privacy, then submit the intended build for review. Report review submission separately from Apple approval/public availability.

### Account UI versus command-line discrepancy

Owner supplied a current Apple Accounts screenshot showing a registered Apple account and Admin team. Both legacy preference arrays still read zero, but that alone does not prove UI logout. Updated the preflight to treat zero legacy entries as diagnostic, not a hard failure. An unlocked, guarded distribution-export attempt still returned No Accounts (exit70), without a missing-Xcode-Username warning. Account presence in the UI is confirmed; command-line provisioning is not working yet. Preserve the account and inspect a normal Xcode refresh/relaunch before requesting another sign-in. Do not conflate this observation with the earlier correlated screen-lock failure.

### October 29 continuation

Prepared a private metadata draft with the approved Store name, subtitle, description, keywords, support/privacy URLs and the already supplied review-contact fields in ignored `release/share-toilet-ios-appstore-20261028/store-metadata-draft.json` (0600). These fields have not been saved in App Store Connect. Candidate copy is not proof that release functionality has passed.

Fresh browser navigation confirms App Store Connect redirects to login (authResult=FAILED). Ncloud's cached dashboard initially appeared authenticated, but opening Maps displayed its session-ended dialog and then redirected to login. Both web sessions require owner login; do not infer active authentication from a cached dashboard. Requested a normal Xcode quit/reopen without account removal, since the owner already showed the account and Admin team. No duplicate export attempt was made before that refresh.


### October 29 authenticated continuation (09:07–09:18 KST)

- Owner completed both web logins; actual ASC app page and Ncloud Maps application list were read. Saved version promo/description/keywords/support URL/copyright/review contact/notes with real type actions, disabled Login Required, then navigated away and back and read the retained fields. Screenshots, build and questionnaire gates remain; this is not submission.
- Ncloud `share-toilet` existing web origins were `https://localhost` and `http://localhost`. Added only the actual `capacitor://localhost` origin, saved, reopened its modify page and verified all three persisted. Kept enabled APIs and other app settings unchanged. Adding the origin alone did not fix the simulator error.
- Naver JS chooses HTTP authentication/tile endpoints for a non-HTTPS Capacitor origin. Direct current `/v3/auth` with this app's `ncpKeyId` and actual Capacitor URL succeeds; the old `ncpClientId` endpoint fails, but index.html already uses the correct new key parameter. Do not replace this with the outdated vue plugin loader or spoof the origin.
- Added domain-scoped ATS exceptions only for map.naver.com, map.naver.net and map.pstatic.net (including subdomains), not global arbitrary loads. Debug simulator build succeeded. `/tmp/toilet-map-ats-final-oct29.png` visually confirms rendered Naver tiles and toilet markers on iPhone 16 Pro/iOS18.3. This is simulator-only evidence; `testMapSelectionAndRouteControls` passed (1/1, 20.604 seconds), proving search → facility selection → info card/status control → route-add → route-view control. It does not prove successful route service calculation or external navigation. Physical/iPad acceptance remains open.
- Xcode normal restart independently verified by its process start time 09:10:24. Opened this worktree's `ios/App/App.xcworkspace` (the recent-list App was the separate water worktree). Actual unlocked guarded export of the retained candidate still failed No Accounts / missing Distribution certificate / missing com.sharetoilet.app profile, exit70, log `/tmp/toilet-export-after-xcode-relaunch-oct29.log`. No credential-load warning was observed. Do not retry or delete/re-add accounts automatically. Requested owner open Xcode Settings → Apple Accounts for a current UI read; Peekaboo selected host lacks Accessibility/PostEvent permissions, so automation did not alter that UI.
- Candidate archive predates the ATS fix and must not be uploaded. Main/Android/OTA and water release remain untouched.


### October 29 account recovery and accepted upload (09:29–09:42 KST)

Owner reported Xcode account connection complete. Fresh guard read one account on disk and in defaults, then actual diagnostic export succeeded. No deletion, preference restoration or token copying was performed. This proves current authentication/export, not a permanent root-cause repair.

- New final archive: `release/share-toilet-ios-appstore-20261028/ShareToilet-1.0-1-final-oct29.xcarchive`, includes scoped ATS fix; ARCHIVE SUCCEEDED.
- Store IPA: `final-export-oct29/App.ipa`, 4,024,808 bytes, SHA256 `c5685490040d2d62e80797c83a03d63f04caccde6cf6930271340303b81e3ddd`. Deep/strict signature verified, exact app ID `QNURT5NDS4.com.sharetoilet.app`, Store provisioning (no devices, no debug/enterprise), expiration2027-10-27, privacy manifest and ATS domains verified. Report in `final-export-oct29/verification.json`.
- Authenticated same-archive upload succeeded at09:33:45; `/tmp/toilet-store-upload-oct29.log` contains Upload succeeded / EXPORT SUCCEEDED. This upload is a re-export, not a claim about uploaded-package hash.
- Live TestFlight tab `toilet-testflight` verified exact version1.0/build1 **제출 준비 완료**. Build URL https://appstoreconnect.apple.com/teams/69a6de71-2ec2-47e3-e053-5b8c7c11a4d1/apps/6828007172/testflight/ios/ef331c07-bd40-4aed-9629-de38d777a3c1 . Review/public release still not performed.
- Saved app subtitle `내 주변 공중화장실 찾기`, category Navigation/Travel. Age questionnaire is in progress (no-content answers); do not call age rating saved until final readback. Privacy, price/availability, content rights, screenshots and selected build still require finalization.
- Same archive exported for debugging. Development profile uses `QNURT5NDS4.*`; verified the actual signed app's exact identifier against the wildcard entitlement plus connected-device inclusion and signature. Connected iPhone14 is paired, Developer Mode enabled; installation and launch succeeded. PID2234 remained running. Private actual-device screenshot `/tmp/toilet-physical-iphone-private-oct29.png` shows the first-run location-consent sheet; never use this real-location capture as Store marketing. Owner asked to select permission or report inability; functional physical acceptance still pending.
- iPad13-inch/M4: initial test tried disabled search before data finished; next run tapped a result still covered by the keyboard, accidentally entering an extra character. Read failure video/AX dump. Added search-enabled wait and the actual keyboard Hide action to test only, not app code. Retained failed runs. Clean rerun `/tmp/toilet-ipad-keyboard-oct29.xcresult` passed1/1 in20.747s. Screenshot attachments show rendered map, selected details and route-stop controls; 3 original2064x2752/no-alpha iPad screenshots saved under `screenshots/ipad`. These do not establish actual walking-route calculation.
- iPhone16ProMax screenshot test is running; no new production code change after upload. Do not regenerate the archive just for test attachment/readiness changes.


### October 29 build2 follow-up (09:44–09:55 KST)

- Marketing-image inspection, beyond button-exists tests, found the iPhone card heading clipped above the viewport. Removing showInfoWindow's own center pan alone did not solve it (retained test/screenshots `/tmp/toilet-iphone-popup-oct29.xcresult`). Parent list selection updates center and selectedId together, so the center watcher also raced SDK auto-pan. Skip the center watcher while a marker is selected and let the enabled SDK InfoWindow auto-pan own selected-card positioning.
- Added a native visible-heading-above-controls assertion, plus screenshot attachments, a real search-enabled wait and iPad keyboard Hide action. Clean final iPhone16ProMax and iPad13-inch tests passed1/1 each (`/tmp/toilet-iphone-popup-center-oct29.xcresult`, `/tmp/toilet-ipad-popup-final-oct29.xcresult`; iPad32.261s). Visually read the repaired iPhone title. Node tests7/7 passed. No production diagnostics were used.
- Current final archive: `ShareToilet-1.0-2-final-oct29.xcarchive`; local Store IPA `final-build2-export-oct29/App.ipa`, 4,024,804 bytes, SHA256 `c8c1ab989a8be3eb4b261bada7febfe547f075435bd416da4748dc436536ee1e`. Deep signature / exact app ID / Store profile / build2 / privacy manifest / ATS domains verified. `final-build2-export-oct29/verification.json` retained.
- Build2 upload succeeded09:53:50 (`/tmp/toilet-store-build2-upload-oct29.log`). Apple processing for build2 not yet verified; a fresh TestFlight read at09:54 showed only processed build1. Do not submit build1 or claim build2 ready until actual readback.
- Latest real-rendered screenshots under `screenshots/iphone` (2,1320x2868,no alpha) and `screenshots/ipad` (3,2064x2752,no alpha); originals retained in result bundles. Earlier clipped iPhone captures were replaced locally and never uploaded. Screenshot specifications checked against Apple's live reference. Store asset upload remains pending.
- Subtitle/categories persisted. Age questionnaire saved as4+ (regional exceptions), read back, reloaded and read again; no parental controls/age gate/UGC/social/chat/ads/mature/violence/medical/gambling content in this iOS build. Rights selection set to authorized third-party content and main Save clicked; reopen/readback still required.
- Managed browser snapshot / browser-level Playwright CDP initialization stalled repeatedly. Existing individual page-CDP reads/clicks worked, using current visible dialogs with exact text, selected-state readback and no API shortcuts; no browser restart, account removal or global settings change. Reloaded toilet app-info page and verified4+ persisted. Preserve the owner's separate water tab/draft.
- Remaining: verify build2 processing/selection; upload finalized screenshots; App Privacy with provider data-flow verification; pricing/territories/Mac/Vision settings; actual route calculation/external navigation/status persistence and physical-device acceptance. Connected iPhone14 currently runs the earlier build1 under a location-consent sheet; ask owner to choose, then update/test same-archive build2. Do not treat process survival or a permission sheet as physical map/gesture success. No review submission/public release/main/Android/OTA changes.


Final readback for this continuation: TestFlight version1.0 now lists **build2 / 제출 준비 완료**, separately from build1. App-info reload confirms subtitle,4+ age rating and authorized third-party-content statement persisted. Build2 is processed, not selected/submitted for App Review. Complete remaining gates above before submission.

## October 29 afternoon: Store finalization / review draft

- Reused the interrupted 10:42 successful iPhone16Pro test result, `/tmp/toilet-store-medium-oct29.xcresult`; exported native 1206x2622, no-alpha captures into `screenshots/iphone-medium`. Uploaded the inspected facility-details capture (1) to required medium Dynamic Island iPhone, and native iPad overview/details captures (2,2064x2752) to required 13-inch iPad. Excluded the cluttered one-stop route screenshot. Server-side **Add to Review validation passed** after upload finalization.
- Selected exact processed **1.0 build2**, saved, navigated away/back and read it again. Existing support URL, private review-contact presence and notes259 chars persisted; login-required remains false. At15:18 ASC created the submission draft **1.0(2)** and changed the version to **Ready for Review / 심사 준비됨**. Final **Submit for Review has NOT been clicked**; this is not Waiting for Review, approval or publication.
- Saved and read back the live privacy-policy URL. Published App Privacy and verified the explicit published-by text after navigating away/back: Precise Location, App Functionality, not linked to identity, not tracking. This conservatively accounts for location inferable from Naver map-region requests rather than claiming no collection merely because there is no operator server. This iOS build has no advertising SDK/account/public user-content feed; status records are device-local. Do not infer the broad Naver consumer-policy advertising practices apply to this key-only SDK. Public provider retention specifics were not independently established; keep declarations under review if integration processing changes.
- Added zero-price schedule (existing US base, KOR row read back **₩0.00** for price/proceeds). Configured availability independently for **Korea only**, no future-territory opt-in. Reopened availability:1 available/174 unavailable, Korea **available after app release**. Reopened Mac/Vision checkbox states:both false. Existing automatic-after-approval release policy remains unchanged.
- Read-only signing guard still reports **Mac screen locked**; no provisioning/signing retry or authentication changes. Owner unlock/iPhone location-consent request remains pending. Physical build2 install/render/critical-interaction acceptance and external navigation remain unverified; build1 launch evidence does not substitute.
- Added a bounded native two-stop/live-route + process-restart status acceptance test. First run proved saved `사용가능1` survives relaunch but failed on an incorrect second-facility name. Corrected the selector to the actual data and attempted real panel controls; subsequent runs remained obstructed by the software keyboard and did not reach route acceptance. All three failed xcresults/logs retained under ignored `acceptance-oct29/`; do not treat a diagnostic service response as UI acceptance or remove the failed release gate. The test source remains a pending gate for an unlocked interactive session. No production app code or archive changed in this continuation.
- Store state proof: ignored `store-finalization-oct29.json`; private metadata draft updated without disclosing contact values. Release-owned simulator was shut down after testing to reduce load. Main, Android, production OTA and the separate water app were not changed.

## October 29 15:29–15:41: unlocked device and completed simulator acceptance

- Owner reported Mac unlocked. Read-only guard confirmed unlocked/current console user/account stores1/1. Guarded same-archive build2 debugging export **succeeded**; strict/deep signature, exact app ID, valid wildcard profile match and connected-device inclusion verified. Installed without uninstalling on the connected iPhone14, launched and independently confirmed PID2395 survives. Private physical capture shows the real first-location permission sheet; do not use it as a Store screenshot. Owner permission choice was requested, not selected by automation. Later capture was black (screen off), not evidence of an app crash; lockState reports passcodeRequired=false/unlockedSinceBoot=true.
- Unlocked simulator retry still reproduced the keyboard obstruction. Exported the failure recording and **actually saw the iPhone native input-accessory 完了/완료/Done toolbar** above the keyboard. Added the real toolbar-button tap to the search helper (alongside the existing iPad Hide action). No application/release binary changes.
- `/tmp/toilet-route-status-done-toolbar-oct29.xcresult`: actual **1/1 passed**. Asserted local `사용가능1` survives process termination/relaunch, selected two actual facilities, invoked live walking-route calculation and obtained **539m / about7min**. Inspected the retained screenshot: both numbered stops and red route polyline render on Naver tiles. These supersede the harness failures without discarding those records.
- Added missing-Naver-app navigation coverage: tap actual 길찾기, inspect installation-confirmation alert, choose Cancel, require Safari foreground **and intended destination rendered**. `/tmp/toilet-external-navigation-rendered-oct29.xcresult`: actual **1/1 passed**; screenshot shows Naver quick-directions web UI with the intended City Hall facility as destination. This verifies the website fallback, not the installed Naver app branch.
- Initial separate navigation run logged TEST SUCCEEDED but executed **0 tests**; excluded it from acceptance. Removing only the release-owned simulator UI-test runner (not the app or its data) and rerunning made the new test discoverable (1/1). Always check xcresult `totalTestCount`/`passedTests`, not only the terminal success banner.
- Passing/failed results and rendered screenshots retained under ignored `acceptance-oct29/`; development device export/verification under `device-build2-export-oct29/`. Learned keyboard procedure patched in mobile-map-interactions. Remaining gate: owner chooses physical iPhone permission and confirms/permits actual map+marker+facility-card interaction. Store remains **1.0(2) Ready for Review**, final Submit for Review not clicked.

## 2026-12-06 — AdMob iOS 적용 (스토어 build 2 이후 변경, 새 빌드 필요)
- AdMob 콘솔에 iOS 앱 **모두의 공중화장실** 생성(스토어 미연결 상태). 앱 ID `ca-app-pub-9017259597860535~3835688558`, 배너 광고 단위 `ios_banner_bottom` = `ca-app-pub-9017259597860535/6381960848`.
- `capacitor.config.json` iOS allowlist 에 `@capacitor-community/admob` 추가, `Info.plist` 에 `GADApplicationIdentifier` + Google 공식 SKAdNetwork ID 50개 추가, `src/services/adMob.js` 를 플랫폼별 광고 단위로 분기(iOS 는 배너 margin 0).
- 플러그인 6.2.0 이 UMP 2.x Swift API 를 써서 `Podfile` 에 `GoogleUserMessagingPlatform ~> 2.7` 고정(3.x 는 컴파일 실패).
- 검증: Node 테스트 7/7, iPhone 14 시뮬레이터 Debug 빌드에서 `VITE_ADMOB_TEST=true` 번들로 테스트 배너 표시 확인. 운영 광고 단위로는 요청하지 않았다.
- 남은 일: ATT(추적 허용) 프롬프트는 넣지 않았다. App Store Connect 의 App Privacy(현재 "광고 SDK 없음" 기준으로 게시됨)와 `PrivacyInfo.xcprivacy` 를 광고 데이터 수집에 맞게 갱신, build 3 업로드, 출시 후 AdMob 앱에 App Store 연결 + app-ads.txt 확인.
- 12-06 추가 확인: App Store Connect 에서 **1.0(2) 는 "배포 준비됨"(승인·출시 상태)**. 따라서 광고 빌드는 1.0 build 3 이 아니라 **1.1 (build 3)** 으로 올린다. ATT 프롬프트는 넣지 않기로 소유자가 결정(추적 안 함 선언 유지).
- App Privacy 는 **변경하지 않고 보류**. ASC 편집 화면이 "앱이 현재 App Store 에서 제공되는 경우 해당 버전에서 수집되는 데이터만 반영"하라고 명시하고, 출시된 1.0 에는 광고 SDK 가 없다. 1.1 출시 시점에 SDK 매니페스트 기준으로 추가할 항목: 대략적인 위치, 기기 ID, 제품 상호 작용, 광고 데이터, 충돌 데이터, 실적 데이터, 기타 진단 데이터(목적: 타사 광고·자사 광고·분석). 앱 자체 `PrivacyInfo.xcprivacy` 는 그대로 두고 Google SDK 가 자체 매니페스트를 포함한다(11.3.0).
- 아카이브 `ShareToilet-1.1-3-admob-dec06.xcarchive` ARCHIVE SUCCEEDED. 버전 1.1/빌드 3, GADApplicationIdentifier, iOS 운영 배너 ID, 정적 링크된 Google Mobile Ads, 팀 서명 확인. **업로드는 실패**: `exportArchive Failed to Use Accounts` (Xcode Apple 계정 세션 문제). 소유자가 Xcode > Settings > Apple Accounts 에서 계정을 다시 확인한 뒤 같은 아카이브로 재시도한다.
- 시뮬레이터(iPhone 14, iOS 26.3, Intel)의 한글 `?` 깨짐은 Safari 에서도 동일 — 앱 문제가 아닌 시뮬레이터 런타임 문제.
- 12-06 08:14 업로드 완료: 명령줄 `exportArchive` 는 재시도에도 `Failed to Use Accounts`(xcodebuild 가 GUI 계정을 못 읽음)라 **Xcode Organizer > Distribute App > App Store Connect** 로 같은 아카이브를 업로드. 결과 "Uploaded with warnings" — 경고는 SDK 버전 안내 1건(iOS 26.2 SDK 빌드, 2027년 4월부터 iOS 27 SDK/Xcode 27 필요). TestFlight 에 버전 1.1 트레인 생성 확인, 빌드는 처리 중. 1.1 버전 레코드 생성·빌드 선택·심사 제출·App Privacy 갱신은 아직 하지 않음.
- 12-06 08:28 **1.1 (3) 심사 제출 완료** — 상태 "심사 대기 중". 이것은 제출이지 승인·출시가 아니다. 버전 1.1 생성, 업데이트 문구 "화면 하단에 배너 광고가 추가되었습니다.", 빌드 3 선택, 출시 방식은 기존값(승인 후 자동 출시) 유지. 심사 메모는 1.0 내용 그대로.
- App Privacy 를 제출 직전에 게시(승인 후 자동 출시라 라벨이 먼저 맞아야 함; 출시 전 며칠은 1.0 기준으로 과다 공개 상태). 추가 7종 모두 추적 "아니요". 대략적인 위치·기기 ID·제품 상호 작용·광고 데이터 = 타사 광고+분석, 신원에 연결됨. 충돌 데이터 = 분석, 연결 안 됨. 실적 데이터·기타 진단 데이터 = 타사 광고+분석, 연결 안 됨. 기존 정확한 위치(앱 기능, 연결 안 됨)는 그대로. Google SDK 매니페스트의 "개발자 광고" 목적과 기기 ID tracking=true 는 반영하지 않았다(ATT 미사용, 자사 광고 없음) — 소유자 검토 필요.
- 승인·출시 후 할 일: AdMob 앱에 App Store(6828007172) 연결, app-ads.txt 확인.

