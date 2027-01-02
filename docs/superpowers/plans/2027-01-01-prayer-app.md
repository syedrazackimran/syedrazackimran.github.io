# Namaz Noor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** approved by the owner on 1 January 2027, including the Jumu'ah time and reminder (Task 9A).

**Goal:** An iPhone prayer app with reliable alerts, Suhoor and Iftar, Qibla and widgets, followed by nearby masjid and jamaat times.

**Architecture:** All time, calendar and scheduling rules are pure functions in a `PrayerCore` module that the app and the widgets share. System services sit behind TCA dependency clients. Features are TCA 1.x reducers with SwiftUI views.

**Tech Stack:** Swift, SwiftUI, swift-composable-architecture 1.x, adhan-swift 1.5.x, AlarmKit, UserNotifications, WidgetKit, Core Location, MapKit.

**Spec:** `docs/superpowers/specs/2027-01-01-prayer-app-design.md`, in the portfolio repository. The app has its own repository; copy the spec and this plan into its `docs/` in Task 1.

**Needs:** a Mac with Xcode for iOS 26 or later, an iPhone on iOS 26 or later, and an Apple Developer account.

## Global Constraints

- Native SwiftUI, iPhone, portrait, minimum iOS 26.
- TCA latest 1.x release, not the 2.0 beta.
- Only free and open-source sources. No server of our own, account, analytics, ads or sign-in.
- Prayer times work offline.
- A prayer time on screen never differs from the time its alert follows.
- Dynamic Type, VoiceOver, light and dark. Body text 17 pt, contrast at least 4.5:1. Touch targets at least 44×44 pt.
- Liquid Glass only on system controls.
- Name `Namaz Noor: Prayer Times`, subtitle `Qibla, Azan Alarm & Masjid`.
- Religious rows (Duha, Tahajjud, avoid times) stay hidden until a scholar confirms them.
- No audio file ships without permission from its rights holder.

## Review Focus

1. Phone's time zone differs from the saved city's: times show in the city's zone and alerts fire at the same instant. (Tests in Tasks 3 and 5.)
2. The app is opened while an alarm is ringing: rescheduling must not silence or remove the ringing alarm. (Task 6.)
3. Notification or alarm permission is turned off after setup: Today and Settings say alerts will not fire. (Task 9.)
4. Between midnight and Fajr: the current window is Isha and the next prayer is today's Fajr, not tomorrow's. (Task 3.)
5. The app stays open across a prayer time or midnight: Today updates without relaunch. (Task 8.)

## Order and gates

| Milestone | Tasks | Done when |
|---|---|---|
| 0. Prove the alarm | 1–2 | The alarm test report is written and the owner has accepted it |
| 1. Ramadan release | 3–12, with 9A | On the App Store |
| 2. Update | 13–15 | Masjid and jamaat times released |

Guide, Calendar and the Hijri file need their own plan.

Proposed date gates (1 Ramadan is probably 9 February in India): alarm test passed by 10 January; scholar named by 10 January and answered by 25 January; submitted to App Review by 28 January. If alerts are not reliable, the date moves.

## File Structure

```
NamazNoor.xcodeproj
App/                  app entry point, Info.plist, entitlements, Sounds/
Widgets/              widget extension
NamazKit/             local Swift package
  Sources/PrayerCore/     models, times, windows, hijri, alert planning, widget entries (depends on Adhan only)
  Sources/Clients/        @DependencyClient types and live values
  Sources/Features/       one folder per feature: reducer + views
  Sources/DesignSystem/   colors, fonts, shared views
  Tests/PrayerCoreTests/  Tests/FeatureTests/  Tests/DesignSystemTests/
docs/                 spec, plan, alarm-test.md
```

Test command for every task (below: `TEST <filter>`):

```bash
xcodebuild test -scheme NamazNoor -destination 'platform=iOS Simulator,name=<installed iOS 26 iPhone>' -only-testing:<filter>
```

Expected: `** TEST SUCCEEDED **`. A new test must first fail because the symbol is missing or the value is wrong. Commit after every task, and after any step that leaves the tests green.

---

## Milestone 0: prove the alarm

### Task 1: Project skeleton

**Files:** Create the structure above, `.gitignore`, `README.md`.

**Interfaces — Produces:** targets `PrayerCore`, `Clients`, `Features`, `DesignSystem`, app `NamazNoor`, extension `NamazNoorWidgets`; App Group `group.<bundle-id>` on both app and extension.

- [ ] Create the Xcode project and local package. Add `https://github.com/pointfreeco/swift-composable-architecture` (up to next major from the latest 1.x) and `https://github.com/batoulapps/adhan-swift` (from 1.5.0).
- [ ] Add `NSAlarmKitUsageDescription` ("Rings your Fajr and Suhoor alarms, even in Silent mode.") and `NSLocationWhenInUseUsageDescription` ("Used to calculate prayer times and the Qibla where you are.").
- [ ] Add the Background Modes "fetch" capability and `BGTaskSchedulerPermittedIdentifiers`.
- [ ] Add one smoke test per test target. Run `xcodebuild test` with no filter; expect `** TEST SUCCEEDED **`.
- [ ] Commit.

### Task 2: Alarm test on a real iPhone

**Files:** Create `App/AlarmSpike.swift` (debug only, removed in Task 6), `docs/alarm-test.md`.

- [ ] Read Apple's current AlarmKit documentation. Build a debug screen that requests authorization and schedules fixed-date alarms with a custom 29-second CAF sound (any sound the owner made), a Stop button and a second Open button.
- [ ] Record each result in `docs/alarm-test.md`, with iOS version and device:
  1. Rings in Silent mode.
  2. Rings with a Focus on.
  3. Rings after force quit, and after a restart.
  4. Rings when the app has not been opened for 3 days.
  5. Custom sound plays. Does it repeat until stopped? Longest length accepted.
  6. Behaviour when the app is hidden, and when locked with Face ID.
  7. Number of alarms scheduled before `maximumLimitReached` (schedule 1 per day ahead until it throws, up to 200).
  8. Open button opens the app and the app learns which alarm it was.
- [ ] Set the decision at the top of the report: **custom sound**, **system sound**, or **stop and redesign** (AlarmKit does not ring reliably). On "stop", return to the spec.
- [ ] Owner accepts the report. Commit.

---

## Milestone 1: Ramadan release

### Task 3: Prayer times and windows

**Files:** Create `PrayerCore/Models.swift`, `PrayerTimes.swift`, `Windows.swift`, `ReligiousReview.swift`; tests `PrayerTimesTests.swift`, `WindowsTests.swift`, `Fixtures/`.

**Interfaces — Produces:**

```swift
enum Prayer: String, Codable, CaseIterable { case fajr, dhuhr, asr, maghrib, isha }
enum AsrSchool: String, Codable { case hanafi, shafi }
enum MethodID: String, Codable, CaseIterable { case karachi, muslimWorldLeague, egyptian, ummAlQura, dubai, qatar, kuwait, moonsightingCommittee, singapore, turkey, tehran, northAmerica }
struct Coordinates: Codable, Equatable { var latitude, longitude: Double }
struct Place: Codable, Equatable { var name: String; var coordinates: Coordinates; var timeZoneID: String; var countryCode: String?; var isManual: Bool }
struct AvoidMargins: Codable, Equatable { var sunriseAfter = 20, dhuhrBefore = 10, maghribBefore = 20 }
enum AlertMode: String, Codable, CaseIterable { case alarm, adhan, beep, silent, off }
enum RamadanView: String, Codable { case automatic, on, off }
struct AppSettings: Codable, Equatable {
  var place: Place?; var method: MethodID?; var school: AsrSchool = .hanafi
  var adjustments: [Prayer: Int] = [:]; var margins = AvoidMargins()
  var alerts: [Prayer: AlertMode] = [.fajr: .alarm, .dhuhr: .adhan, .asr: .adhan, .maghrib: .adhan, .isha: .adhan]
  var reminderMinutes: Int?; var duhaReminder = false; var tahajjudReminder = false
  var ramadanView: RamadanView = .automatic; var suhoorAlarmMinutes: Int?; var hijriOffset = 0
  var confirmedRamadanStart: CalendarDay?; var confirmedEid: CalendarDay?; var ramadanNotYetOn: CalendarDay?
}
struct CalendarDay: Codable, Hashable, Comparable { var year, month, day: Int
  init(_ instant: Date, timeZone: TimeZone); func adding(days: Int) -> CalendarDay }
struct DayTimes: Equatable { let day: CalendarDay; let fajr, sunrise, dhuhr, asr, maghrib, isha: Date; func time(of: Prayer) -> Date }
func dayTimes(_ day: CalendarDay, settings: AppSettings) -> DayTimes?        // nil: no place, or uncalculable
func defaultMethod(countryCode: String?) -> MethodID                      // IN, PK, BD: karachi; SA: ummAlQura; AE: dubai; QA: qatar; KW: kuwait; EG: egyptian; SG: singapore; TR: turkey; IR: tehran; US, CA: northAmerica; else muslimWorldLeague
struct Windows: Equatable { let duha, avoidSunrise, avoidNoon, avoidSunset: DateInterval; let tahajjudStart: Date }
func windows(_ today: DayTimes, nextFajr: Date, margins: AvoidMargins) -> Windows
enum NowState: Equatable { case prayer(Prayer), duha, avoid(until: Date), nothing }
func nowState(at: Date, settings: AppSettings, reviewed: Bool) -> NowState
func nextPrayer(after: Date, settings: AppSettings) -> (prayer: Prayer, time: Date)?
enum ReligiousReview { static let approved = false }
```

- [ ] Write the failing tests. Chennai = 13.0827, 80.2707, `Asia/Kolkata`, Karachi:

```swift
@Test func chennaiTimes() throws {
  let t = try #require(dayTimes(.init(year: 2027, month: 1, day: 1), settings: .chennai))
  #expect(hhmm(t.fajr) == "05:15"); #expect(hhmm(t.sunrise) == "06:31"); #expect(hhmm(t.dhuhr) == "12:13")
  #expect(hhmm(t.asr) == "16:17"); #expect(hhmm(t.maghrib) == "17:53"); #expect(hhmm(t.isha) == "19:09")
}
@Test func shafiAsr() { #expect(hhmm(shafiDay.asr) == "15:28") }
@Test func chennaiWindows() {
  #expect(range(w.duha) == "06:51-12:03"); #expect(range(w.avoidSunrise) == "06:31-06:51")
  #expect(range(w.avoidNoon) == "12:03-12:13"); #expect(range(w.avoidSunset) == "17:33-17:53")
  #expect(hhmm(w.tahajjudStart) == "01:28")   // 2 January
}
@Test func beforeFajr() {          // 2027-01-02 02:00 IST
  #expect(nowState(at: at("02:00", day: 2), settings: .chennai, reviewed: true) == .prayer(.isha))
  #expect(nextPrayer(after: at("02:00", day: 2), settings: .chennai)?.time == times(day: 2).fajr)
}
@Test func afterIsha() { #expect(nextPrayer(after: at("23:00", day: 1), settings: .chennai)?.prayer == .fajr) }
@Test func unreviewedHidesDuhaAndAvoid() {
  #expect(nowState(at: at("07:30", day: 1), settings: .chennai, reviewed: false) == .nothing)
  #expect(nowState(at: at("17:40", day: 1), settings: .chennai, reviewed: false) == .prayer(.asr))
}
@Test func cityZoneWinsOverDeviceZone() { /* same instants with TimeZone.default set to America/New_York */ }
@Test func londonIshaAfterMidnight() { /* mid-June, 00:30: window is .prayer(.maghrib), next is yesterday's Isha; check yesterday, today and tomorrow */ }
@Test func polarNightReturnsNil() { /* 78.22, 15.65 on 2027-12-21 → nil */ }
```

  Between sunrise and Dhuhr with nothing else to show, `nowState` is `.duha` when reviewed, otherwise `.nothing`. Between Fajr and sunrise it is `.prayer(.fajr)`.
- [ ] Add `referenceTimes` test: for Chennai, Delhi, Srinagar, London and Oslo on the 15th of March, June, September and December 2027, save AlAdhan responses as fixtures with the same method, school and high-latitude rule, and assert each time within 60 seconds, allowing for each method's built-in offsets in adhan-swift (for example +1 minute on Dhuhr for Karachi, Muslim World League, Egyptian, North America and Singapore; more for Dubai and Moonsighting Committee).
- [ ] Run `TEST PrayerCoreTests`, expect failure; implement; expect success. Commit.

### Task 4: Hijri date and Ramadan state

**Files:** Create `PrayerCore/Hijri.swift`, `Ramadan.swift`; test `RamadanTests.swift`.

**Interfaces — Consumes:** `CalendarDay`, `Settings`. **Produces:**

```swift
struct HijriDate: Equatable { let year, month, day: Int }
func hijriDate(_ day: CalendarDay, offset: Int) -> HijriDate      // Calendar(.islamicUmmAlQura) of (day + offset)
enum RamadanQuestion: Equatable { case hasStarted, isEid }
struct RamadanState: Equatable { let isActive: Bool; let question: RamadanQuestion? }
func ramadanState(_ day: CalendarDay, settings: AppSettings) -> RamadanState
enum RamadanAnswer { case today, tomorrow, notYet }
func applying(_ answer: RamadanAnswer, to question: RamadanQuestion, on day: CalendarDay, settings: AppSettings) -> AppSettings
```

Rules:
- `hasStarted` is asked from 29 Sha'ban until confirmed, up to 3 Ramadan. `isEid` is asked from 29 Ramadan until confirmed or until the last active day has passed.
- `today`/`tomorrow` store that day in `confirmedRamadanStart` or `confirmedEid` and set `hijriOffset` (clamped to -2...2) so the day is 1 Ramadan or 1 Shawwal.
- `notYet` sets `ramadanNotYetOn`; no question that day. For `hasStarted`, days up to and including it are inactive; later days follow the calculation, so the next Suhoor alarm is still planned.
- Confirmed days, not the offset, decide `isActive`: start ≤ day < Eid. Without a confirmed Eid the last active day is the offset-adjusted 1 Shawwal + 1.
- Ignore a confirmed or "not yet" day more than 40 days from the day being evaluated.
- `.on` and `.off` never ask a question.

- [ ] Write the failing tests:

```swift
@Test func knownDates() {
  #expect(hijriDate(d(2027,1,1), offset: 0) == .init(year: 1448, month: 7, day: 23))
  #expect(hijriDate(d(2027,2,8), offset: 0) == .init(year: 1448, month: 9, day: 1))
}
@Test func asksFrom29Shaban() { #expect(ramadanState(d(2027,2,6), settings: s).question == .hasStarted) }
@Test func indiaStartsADayLater() {
  let next = applying(.tomorrow, to: .hasStarted, on: d(2027,2,8), settings: s)
  #expect(next.hijriOffset == -1); #expect(ramadanState(d(2027,2,8), settings: next).isActive == false)
  #expect(ramadanState(d(2027,2,9), settings: next).isActive)
}
@Test func staysOnUntilEidConfirmed() {   // calculated 1 Shawwal = 9 March
  #expect(ramadanState(d(2027,3,9), settings: s).isActive); #expect(ramadanState(d(2027,3,10), settings: s).isActive)
  #expect(!ramadanState(d(2027,3,11), settings: s).isActive)
}
@Test func manualOffWins() { /* .off → inactive, question nil */ }
@Test func notYetOn8February() {
  let next = applying(.notYet, to: .hasStarted, on: d(2027,2,8), settings: s)
  #expect(ramadanState(d(2027,2,8), settings: next) == .init(isActive: false, question: nil))
  #expect(ramadanState(d(2027,2,9), settings: next) == .init(isActive: true, question: .hasStarted))
}
@Test func lastYearsAnswersAreIgnored() { /* 2027 confirmations; on 29 Sha'ban 1449 the question is asked again */ }
```

- [ ] Run `TEST PrayerCoreTests`, fail; implement; pass. Commit.

### Task 5: Alert planning

**Files:** Create `PrayerCore/AlertPlan.swift`; test `AlertPlanTests.swift`.

**Interfaces — Consumes:** Tasks 3 and 4. **Produces:**

```swift
enum AlertKind: Hashable { case prayer(Prayer), reminder(Prayer), duha, tahajjud, suhoor, jamaatReminder(String), openApp }
enum Delivery: Equatable { case alarm, adhan, beep, silent }
struct PlannedAlert: Equatable, Identifiable { let id: String; let kind: AlertKind; let fireDate: Date; let delivery: Delivery }
struct AlertPlan: Equatable { let notifications, alarms: [PlannedAlert]; let coveredUntil: Date? }
func planAlerts(now: Date, settings: AppSettings, alarmsAllowed: Bool, reviewed: Bool, alarmLimit: Int) -> AlertPlan
```

Rules:
- `id` is `"<kind>-<yyyy-MM-dd>"`. Past instants are never planned. Nothing is planned more than 30 days ahead or after `coveredUntil`.
- Alarms: the soonest `alarmLimit` across all kinds. `alarmLimit` is Task 2's measured count minus 10%. Alarm-mode prayers after the last alarm that fits become `.adhan` notifications, inside the 64.
- If alarms are not allowed, `.alarm` becomes `.adhan`, except Suhoor, which becomes `.beep` (an Adhan before Fajr could suggest the fast has begun) and ranks with prayers.
- At most 64 notifications. Order of filling: prayers (and Suhoor fallback) for the first 7 days; reminders within those 7 days only; then more prayers. Keep one slot for `openApp`, which fires at `coveredUntil`.
- `coveredUntil` is the last instant up to which every enabled prayer has an alarm or notification.
- Duha and Tahajjud reminders only when `reviewed`.

- [ ] Write the failing tests: `neverMoreThan64` (every reminder on), `sevenDaysOfPrayersWithAllReminders`, `lastNotificationIsOpenApp`, `offPrayerIsNotPlanned`, `deniedAlarmFallsBackToAdhan` (`plan.alarms.isEmpty`, Fajr delivery `.adhan`), `suhoorAlarmOnlyInRamadan` (45 minutes: fires at Fajr − 2700 s; none on 15 January), `suhoorPlannedThroughEidMargin` (alarm on 10 March), `maghribDeliveryUnchangedInRamadan`, `nothingInThePast`, `sameInstantsWhenDeviceZoneDiffers`, `coveredUntilIsEarlierEnd`, `oneReminderDoesNotShortenPrayerCoverage`, `suhoorAndFajrShareAlarmLimit`, `openAppFiresAtCoveredUntil`, `deniedSuhoorAlarmBeeps`.
- [ ] Run, fail; implement; pass. Commit.

### Task 6: Alert clients, sounds and rescheduling

**Files:** Create `Clients/NotificationClient.swift`, `AlarmClient.swift`, `SettingsStore.swift`, `AudioClient.swift`, `Features/AlertScheduler.swift`, `App/Sounds/`; delete `App/AlarmSpike.swift`; test `FeatureTests/AlertSchedulerTests.swift`.

**Interfaces — Consumes:** `AlertPlan`. **Produces:**

```swift
@DependencyClient struct NotificationClient { var status: () async -> Permission = { .notDetermined }; var request: () async throws -> Bool; var replacePending: ([PlannedAlert]) async throws -> Void }
@DependencyClient struct AlarmClient { var status: () async -> Permission = { .notDetermined }; var request: () async throws -> Bool
  var scheduled: () async throws -> [ScheduledAlarm]; var cancel: (UUID) async throws -> Void; var schedule: (UUID, PlannedAlert) async throws -> Void }
enum Permission: Equatable { case notDetermined, granted, denied }
struct ScheduledAlarm: Equatable { let id: UUID; let isAlerting: Bool }
@DependencyClient struct AudioClient { var playAdhan: (Prayer) async throws -> Void; var stop: () async -> Void; var hasRecording: (Prayer) -> Bool = { _ in false } }
struct AlertScheduler { func reschedule(settings: AppSettings, now: Date) async throws -> AlertPlan }
extension SharedKey where Self == FileStorageKey<AppSettings> { static var settings: Self }   // App Group container, settings.json
```

- [ ] Write failing tests with test clients: `reschedulesBothKinds`; `neverCancelsARingingAlarm` (a scheduled alarm with `isAlerting: true` gets no `cancel`); `alarmLimitKeepsSoonest` (schedule throws on the 6th: first 5 kept, `coveredUntil` is the 5th); `noPlaceSchedulesNothing`, `concurrentReschedulesDoNotDuplicate`, `unchangedAlarmIsNotCancelled`, `failedScheduleKeepsExistingFajr`.

  `AlertScheduler` runs one reschedule at a time and the latest settings win (an actor alone is not enough, because actors are re-entrant at `await`). Alarm `UUID` is derived from `PlannedAlert.id` plus `fireDate`. Diff instead of cancel-all: keep matching alarms, schedule missing ones, then cancel obsolete ones that are not alerting (at the limit, cancel obsolete ones first). Schedule alarms before notifications; if the limit is hit, plan again with the achieved count, then call `replacePending`. Default: `@Shared(.settings) var settings = AppSettings()`.
- [ ] Run `TEST FeatureTests`, fail; implement; pass. Commit.
- [ ] Wire live values. Notification triggers use calendar components with an explicit `timeZone`. The alarm's Open intent carries the alert's kind and id.
- [ ] Add a `UNUserNotificationCenterDelegate` whose `willPresent` returns `[.banner, .list, .sound]`.
- [ ] Check that a foreground notification still shows. Notification sounds: 29-second CAF clips `fajr.caf`, `adhan.caf`, `beep.caf`. Until a cleared recording exists, `.adhan` uses the default sound and `hasRecording` is false.
- [ ] Reschedule on launch and foreground, settings change, location change, `NSSystemTimeZoneDidChange`, significant time change, and `BGAppRefreshTask` (best effort).
- [ ] On the iPhone: set a Fajr time 3 minutes ahead using the adjustment, confirm the alarm rings and Open reaches the app. Commit.

### Task 7: Design system

**Files:** Create `DesignSystem/Colors.swift`, `Typography.swift`, `NextPrayerCard.swift`, `PrayerRow.swift`; `App/AppIcon.icon`; test `DesignSystemTests/ContrastTests.swift`.

**Interfaces — Produces:** `enum Palette` with light/dark pairs `background, ink, muted, accent, gold, warning`, plus `card` (`#0f4a37` in both appearances), `onCard` (`#f6efdc`) and `cardWarning` (`#ffc56b`); `func contrast(_ a: Hex, _ b: Hex) -> Double`.

| Token | Light | Dark |
|---|---|---|
| background | `#f6f2e9` | `#07110e` |
| ink | `#17221d` | `#f1ebdc` |
| muted | `#55605a` | `#a3b0a9` |
| accent | `#0f4a37` | `#d3b470` |
| gold | `#7d6026` | `#d3b470` |
| warning | `#8a4b08` | `#ffc56b` |

- [ ] Write the failing test: every text token against its background in both appearances is `>= 4.5`; `contrast(onCard, card) >= 4.5` and `contrast(cardWarning, card) >= 4.5`.
- [ ] Implement. Headings and large numbers use `.fontDesign(.serif)`; lists use the system font; Arabic uses the system Arabic font. Use only text styles that scale.
- [ ] Build icon option A (arch and sun, from `assets/prayer-app-brand-widgets.png`) in Icon Composer.
- [ ] Run, pass. Commit.

### Task 8: Today screen

**Files:** Create `Features/Today/TodayFeature.swift`, `TodayView.swift`, `Features/App/AppFeature.swift`; test `TodayFeatureTests.swift`.

**Interfaces — Consumes:** Tasks 3–7. **Produces:** `TodayFeature` (`State`: `@Shared(.settings)`, `now`, `question: RamadanQuestion?`; actions `task`, `tick`, `alertModeChanged(Prayer, AlertMode)`, `answered(RamadanAnswer)`, `settingsTapped`); `AppFeature` action `alertOpened(AlertKind)`; `AppFeature` with tabs `today`, `qibla`.

- [ ] Sketch the busiest state first (Ramadan, Suhoor and Iftar rows, Friday) and show the owner.
- [ ] Write failing `TestStore` tests using `.dependencies { $0.date = .constant(now); $0.continuousClock = TestClock() }`: `tickCrossingAsrMovesNextPrayer`, `crossingMidnightRebuildsDay`, `answeringRamadanReschedules`, `changingAlertModeReschedules`, `afterIshaShowsTomorrowFajr`, `notificationTapOffersAdhan`, `alarmOpenOffersAdhan`, `noRecordingShowsNoPlaySheet`, `hijriDateInHeader`, `uncalculableDayShowsMessage`.

  `alertOpened` shows a "Play full Adhan" sheet only if `hasRecording`. Ramadan and Friday labels follow the day of the next prayer, not today. After Isha the timetable shows tomorrow.
- [ ] Implement the reducer, then the view per the spec's Today section: Friday label "Jumu'ah"; in Ramadan, "Suhoor ends"/"Iftar" rows and card labels; Duha, Tahajjud and the amber line only when `ReligiousReview.approved`. Before Maghrib the amber line reads the scholar-confirmed wording. The countdown uses `Text(timerInterval:)`.
- [ ] Check the simulator at the largest text size, VoiceOver labels on rows, light and dark. Run tests. Commit.

### Task 9: Location, first launch and Settings

**Files:** Create `Clients/LocationClient.swift`, `Features/Onboarding/`, `Features/Settings/`; tests `OnboardingFeatureTests.swift`, `SettingsFeatureTests.swift`.

**Interfaces — Produces:**

```swift
@DependencyClient struct LocationClient { var status: () -> Permission = { .notDetermined }; var request: () async -> Bool = { false }
  var current: () async throws -> Place; var search: (String) async throws -> [Place] }
func movedFar(from: Coordinates, to: Coordinates) -> Bool      // > 25_000 m, in PrayerCore
```

- [ ] Write failing tests: `deniedLocationOffersCitySearch`; `manualCityIsNeverReplaced`; `movingOver25kmUpdatesPlaceAndReschedules`; `moving10kmDoesNothing`; `deniedNotificationsShowWarning`; `deniedAlarmShowsFallbackNote`; `adjustmentIsClampedTo30`, `offlineGeocodingStillSavesPlace` (coordinates, `TimeZone.current`, name "Current location"), `movingTellsUserTimesChanged`.
- [ ] Implement first launch (explain, location or city, Hanafi or Shafi, notification and alarm permission) and Settings with every item in the spec except jamaat times, plus "Alerts set until <date>", the hidden or Face ID-locked warning, a Credits screen, a "Report a wrong time" mail link, and the privacy policy link.
- [ ] Recheck permissions on every foreground; Today and Settings say when alerts will not fire.
- [ ] Run tests. Commit.

### Task 9A: Jumu'ah time and reminder

**Files:** Create `PrayerCore/Jumuah.swift`; modify `Models.swift`, `AlertPlan.swift`, `TodayFeature.swift`, `TodayView.swift`, `Features/Settings/`; test `JumuahTests.swift`.

**Interfaces — Consumes:** `AppSettings`, `DayTimes`, `planAlerts`. **Produces:**

```swift
struct JumuahSetting: Codable, Equatable { var masjidName: String; var hour, minute: Int; var reminderMinutes: Int?; var coordinates: Coordinates; var editedOn: CalendarDay }
func jumuahDate(_ setting: JumuahSetting, on day: CalendarDay, timeZone: TimeZone) -> Date?   // nil unless Friday
func jumuahVisible(_ setting: JumuahSetting, at: Coordinates) -> Bool                        // <= 25_000 m
// AppSettings gains: var jumuah: JumuahSetting?      AlertKind gains: case jumuahReminder
```

The reminder is an ordinary notification (delivery `.beep`), ranks with reminders, and defaults to 30 minutes before. The time never changes the Dhuhr time or its alert.

- [ ] Write failing tests (1 January 2027 is a Friday):

```swift
@Test func fridayOnly() {
  #expect(hhmm(jumuahDate(j, on: d(2027,1,1), timeZone: ist)!) == "13:15")
  #expect(jumuahDate(j, on: d(2027,1,2), timeZone: ist) == nil)
}
@Test func reminder30MinutesBefore() { /* plan contains jumuahReminder at 12:45 on 1 January */ }
@Test func noReminderWhenNilOrHidden() { /* reminderMinutes nil, or place more than 25 km away */ }
@Test func dhuhrAlertUnchanged() { /* Dhuhr alerts identical with and without jumuah */ }
@Test func oldSettingsStillDecode() { /* settings.json without "jumuah" */ }
```

- [ ] Run `TEST PrayerCoreTests`, fail; implement; pass.
- [ ] Settings: a "Jumu'ah" section (masjid name, time, reminder off or minutes). Today on Fridays: a line under Jumu'ah, "Jamaat 1:15 · <masjid>", with the last-edited date. Saving reschedules.
- [ ] Run tests. Commit.

### Task 10: Qibla

**Files:** Create `Clients/HeadingClient.swift`, `PrayerCore/Qibla.swift`, `Features/Qibla/`; tests `QiblaTests.swift`, `QiblaFeatureTests.swift`.

**Interfaces — Produces:** `func qiblaBearing(_ c: Coordinates) -> Double`; `struct HeadingReading: Equatable { let trueDegrees: Double?; let accuracy: Double }`; `@DependencyClient struct HeadingClient { var readings: () -> AsyncStream<HeadingReading> = { AsyncStream { $0.finish() } } }` (`trueDegrees` is nil when Core Location reports a negative value).

- [ ] Write failing tests: `abs(qiblaBearing(chennai) - 287.93) < 0.1`; `alignedWithin3Degrees` (285 true, 290.9 true; 291 false); `wraparound` (bearing 1°, heading 359° is aligned); `nilTrueHeadingShowsStillDial`; `poorAccuracyAsksCalibration` (accuracy < 0 or > 20).
- [ ] Implement with one haptic on entering alignment. The live `HeadingClient` starts location updates and heading updates on the same manager (`trueHeading` needs both). Manual city shows "Compass assumes you are in <city>". Check on the iPhone against a known direction. Commit.

### Task 11: Widgets

**Files:** Create `PrayerCore/WidgetEntries.swift`, `Widgets/`; test `WidgetEntriesTests.swift`.

**Interfaces — Produces:** `struct WidgetEntry: Equatable { let date: Date; let next: Prayer; let nextTime: Date; let label: String; let place: String; let times: [Prayer: Date]; let timeZoneID: String }`; `func widgetEntries(now: Date, settings: AppSettings, days: Int) -> [WidgetEntry]`.

- [ ] Write failing tests: one entry now plus one at each prayer time for 3 days; `next` after Isha is Fajr; Ramadan labels "Suhoor ends" and "Iftar"; Friday label "Jumu'ah"; no place or uncalculable day gives `[]`; labels follow the day of `next`.
- [ ] Implement `systemSmall`, `systemMedium`, `accessoryInline`, `accessoryRectangular`, `accessoryCircular` with `Text(timerInterval:)`. The provider wraps entries as `enum Content { case prayer(WidgetEntry), needsPlace }` and always returns at least one entry dated now: policy `.atEnd`, or `.never` for `needsPlace`, which shows "Open Namaz Noor to set your city". Reload timelines after every reschedule, after `try await $settings.save()` so the widget reads current values.
- [ ] Check all five on the iPhone, light, dark and tinted. Commit.

### Task 12: Release

- [ ] Scholar confirms avoid times, Duha, Tahajjud and wording. Apply changes, set `ReligiousReview.approved = true`, update tests. If unconfirmed at submission, ship with it `false`.
- [ ] Compare a full month, including a summer month, with the owner's mosque timetable; record differences in `docs/`.
- [ ] Sounds: add only recordings with permission (the Malmö Fajr file needs a listen and CC BY 3.0 credit). Otherwise keep system sounds and remove "Azan" claims from the listing text and screenshots.
- [ ] Seven days of real use on the owner's iPhone through TestFlight with no missed alert.
- [ ] Publish privacy and support pages in the portfolio's `public/`. Listing: name, subtitle, keywords from the spec (remove `ramadan` or others if over 100 characters, and `masjid`/`mosque`/`near` from this release, changing the subtitle to `Qibla & Azan Alarm`), screenshots, privacy answers.
- [ ] Run the full test suite. Submit. Tag `v1.0`.

---

## Milestone 2: masjid and jamaat times

### Task 13: Masjid search

**Files:** Create `PrayerCore/Mosques.swift`, `Clients/MosqueSearchClient.swift`, `Features/Masjid/`; tests `MosqueTests.swift`, `MasjidFeatureTests.swift`.

**Interfaces — Produces:** `struct Mosque: Equatable, Identifiable { let id: String; let name, address: String; let coordinates: Coordinates; let category: String? }`; `func mergedMosques(_ results: [[Mosque]], from origin: Coordinates) -> [Mosque]`; `func distance(_ a: Coordinates, _ b: Coordinates) -> Double`; `@DependencyClient struct MosqueSearchClient { var search: (String, Coordinates) async throws -> [Mosque] }`.

- [ ] First, run the queries "mosque", "masjid", "pallivasal", "பள்ளிவாசல்", "مسجد" against 20 Chennai mosques the owner lists; record how many appear. If fewer than 15, stop and ask the owner.
- [ ] Write failing tests: same name within 50 m merges; restaurant, store and school categories are dropped; a dargah with no category is kept; sorted by distance; offline shows Retry; no search before the tab appears; reduced accuracy shows "approximate" and no arrow.
- [ ] Implement: temporary full accuracy request (`NSLocationTemporaryUsageDescriptionDictionary`), search box, arrow using `HeadingClient`, Directions via `MKMapItem.openInMaps`. Add the Masjid tab. Commit.

### Task 14: Jamaat times

**Files:** Create `PrayerCore/Jamaat.swift`, `Features/Jamaat/`; modify `Models.swift`, `AlertPlan.swift`, `TodayView.swift`, `WidgetEntries.swift` only if labels need it; test `JamaatTests.swift`.

**Interfaces — Produces:**

```swift
enum JamaatSlot: String, Codable, CaseIterable { case fajr, dhuhr, asr, maghrib, isha }   // Friday uses AppSettings.jumuah (Task 9A)
enum JamaatTime: Codable, Equatable { case clock(hour: Int, minute: Int), afterAdhan(minutes: Int) }
struct JamaatConfig: Codable, Equatable { var name: String; var coordinates: Coordinates; var times: [JamaatSlot: JamaatTime]; var editedOn: Date; var reminderMinutes: Int? }
func jamaatDate(_ slot: JamaatSlot, config: JamaatConfig, day: DayTimes, timeZone: TimeZone) -> Date?
func jamaatVisible(_ config: JamaatConfig, at: Coordinates) -> Bool   // <= 25_000 m
// AppSettings gains: var jamaat: JamaatConfig?
```

- [ ] Write failing tests: clock 13:15; 5 minutes after Maghrib = 17:58 on 1 January Chennai; Friday shows `AppSettings.jumuah` in place of the `dhuhr` jamaat; hidden beyond 25 km; prayer alerts identical with and without jamaat; reminder planned only when set; old `settings.json` without `jamaat` still decodes.
- [ ] Implement the editor (from a Masjid row or a typed name), the "Jamaat" line on Today with the last-edited date, and the optional reminder. Commit.

### Task 15: Release the update

- [ ] Restore `masjid`, `mosque`, `near` keywords and the subtitle `Qibla, Azan Alarm & Masjid`. Full test suite, TestFlight, submit, tag `v1.1`.
