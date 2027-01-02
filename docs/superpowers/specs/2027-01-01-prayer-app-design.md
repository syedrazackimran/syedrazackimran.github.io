# Prayer app, version 1: design

Status: approved on 1 January 2027 on the owner's instruction, after an Opus review and its fixes. Proposed name: **Namaz Noor**. Open items are listed at the end.
Items marked **(my call)** were decided by the writer and not yet confirmed by the owner.

## Intent

A calm, minimal, premium iPhone app for daily prayer that feels like a real, native app. It shows accurate times for where you are, alerts you reliably, points to the Qibla, shows the Hijri calendar and tells you the rak'ats.

The owner is building it for their portfolio and their own daily use. Downloads and income are not goals, so quality and trust come before feature count.

## Release order

1. A real-iPhone Fajr alarm test, before anything else.
2. First release, through TestFlight on the owner's phone and then the App Store: prayer times, alerts, Suhoor and Iftar, the Jumu'ah time and reminder, Qibla, Home and Lock Screen widgets. Aim for before Ramadan (probably 9 February 2027 in India), but move the date if alerts are not reliable.
3. Update: nearby masjid and jamaat times.
4. Later: Guide (after scholar review), Calendar, Hijri adjustment file.

The first release has no Masjid, Guide or Calendar tab. Today still shows the Hijri date.

## Goals

- Open the app and know the next prayer and time left within about two seconds.
- Prayer times work offline, with no server, account or API key.
- Alerts the user can rely on, especially Fajr.
- Only free and open-source sources.

## Non-goals (later versions)

Moon phase, moonrise and moonset. Quran, duas, how-to-pray and Wudu lessons. Live Activity. Android, iPad and Apple Watch layouts. Languages other than English (Arabic prayer names are shown).

## Anti-goals

Ads, sign-in, social features, analytics tracking, clutter, or a prayer time on screen that differs from the time its alert follows. Jamaat times are a separate, labelled thing.

## Constraints

- Native SwiftUI, iPhone, portrait. Minimum iOS 26 **(my call**, needed for AlarmKit).
- The app lives in its own repository, not in the portfolio repository that holds this document.
- Free app **(my call)**.
- Support Dynamic Type, VoiceOver, light and dark mode.

## Name and App Store listing

- App name: `Namaz Noor: Prayer Times` (24 of 30 characters). Noor means light.
- Subtitle: `Qibla, Azan Alarm & Masjid` (26 of 30).
- Keywords: `salah,salat,adhan,athan,tahajjud,duha,islamic,calendar,hijri,widget,rakat,ramadan,mosque,near,fajr`
- App Store searches (India and US) on 1 January 2027 showed no app with "Namaz Noor" in its name. "Noor" alone is used by many apps. Trademark and domain are not checked. Backup: Namaz Ghar (India store checked only).

## Architecture

The Composable Architecture (TCA), as the owner asked. Use the latest 1.x release, not the 2.0 beta **(my call)**.

- Features: Onboarding, Today, Qibla, Masjid, Calendar, Guide, Settings, composed in one app feature.
- Dependency clients for prayer times, location, heading, notifications, alarms, audio, mosque search, storage and the Hijri file, so each feature can be tested with `TestStore`.
- Settings and saved city are shared with the widget extension through an App Group. Widgets read them directly and do not run a TCA store **(my call)**.

## Competitors

From comparison articles dated December 2026, some written by competing apps. Not installed or tested.

| App | Noted for |
|---|---|
| Pillars | Free, no ads, widgets, mosque times on iPhone. Closest to this design. |
| MAWAQIT | Your own mosque's times, free, no ads |
| Muslim Pro | Broadest features; ads in the free version, widgets in Premium |
| Athan (IslamicFinder) | Many features; ads in the free version |

Where this app aims to be better: calm premium design, clear Duha, Tahajjud and avoid times, offline, no ads, no tracking. Pillars already covers much of this, so quality is what has to set it apart.

## Approaches considered

| Choice | Options | Picked and why |
|---|---|---|
| Platform | Native SwiftUI; Flutter or React Native; web app | SwiftUI **(my call**, not objected to): best alarms, widgets and compass, and the owner's main stack. Cross-platform still needs native alarm code. A web app cannot schedule Adhan while closed. |
| Prayer times | Calculate on device; AlAdhan API cached monthly; mix | On device **(my call**, recommended in discussion): offline, no limits, no outages. The API depends on a free service with no warranty. Mixing can make alerts and screen disagree. |
| Visual style | Paper; Night; Sky | Paper, refined to emerald, ivory and gold (owner's pick). Dark mode uses the dark variant of the same layout. |

## Release

Target is the App Store **(my call)**, tested on the owner's iPhone first. The release date is open.

## Screens

Five tabs in the system tab bar (Today, Qibla, Masjid, Calendar, Guide). Settings opens from Today.

![Today: "After" is the design](assets/prayer-app-today.png)

![Other screens](assets/prayer-app-screens.png)

The mockups show layout and mood. Where they differ from the text, the text wins: they use stand-in fonts and their small text is below the sizes required here.

### Today

1. Place name and Hijri date. Settings button (at least 44×44 pt).
2. One solid card: next prayer, its time, time left, and a "Now" line (current prayer window, or an amber "Avoid prayer until …").
3. Timetable with no card around it: Fajr, Sunrise, Dhuhr (named Jumu'ah on Fridays), Asr, Maghrib, Isha. Each prayer shows its Arabic name and alert state; tapping it changes the alert.
4. Quiet rows: Duha window (under Sunrise), and Tahajjud start (under Isha). Sunrise and Maghrib serve as sun rise and set.

From the end of the sunrise avoid period to Dhuhr the "Now" line shows Duha time, or nothing if Duha is hidden; from Isha to Fajr it shows Isha.

The screen scrolls at large text sizes. Past rows are dimmed but keep 4.5:1 contrast. After Isha, the card shows tomorrow's Fajr.

### Qibla

Follows the system light or dark setting (the mockup shows dark) **(my call)**. Compass using true heading, with the bearing in degrees. Haptic and gold glow within ±3° **(my call)**. Ask for calibration when heading accuracy is poor. With a manually chosen city, show that city's bearing and say the compass assumes you are there. If true heading is unavailable (negative, for example without location permission), do not substitute magnetic heading: show the bearing from true north on a still dial, with a button to allow location.

### Calendar

Gregorian month with Hijri day under each date, using the Umm al-Qura calendar plus a user offset of −2 to +2 days. The Hijri date changes at midnight **(my call)**. Key dates: 1 Muharram, Ashura (10 Muharram), 12 Rabi al-Awwal, 27 Rajab, 15 Sha'ban, 1 Ramadan, 1 Shawwal, 9 and 10 Dhu al-Hijjah. Mark observances that differ between communities as "observance varies".

### Guide

Rak'ats per prayer, including Jumu'ah and Witr, by school (Hanafi or Shafi). Notes on the times to avoid prayer, including after the Fajr prayer until sunrise and after the Asr prayer until sunset.

Hanafi draft, **to be checked by a scholar**, as is the Shafi version:

| Prayer | Before | Fard | After |
|---|---|---|---|
| Fajr | 2 | 2 | |
| Dhuhr | 4 | 4 | 2 |
| Asr | 4 optional | 4 | |
| Maghrib | | 3 | 2 |
| Isha | 4 optional | 4 | 2, then 3 Witr |

Some nafl prayers are left out. Jumu'ah rows and the Shafi table are not written yet; they come with the scholar review. If a school's content is not reviewed by release, that table is hidden rather than shipped unchecked **(my call)**.

One school setting (Hanafi or Shafi) drives both Asr time and rak'at tables. Maliki and Hanbali users choose Shafi for Asr timing **(my call)**.

### Settings

Alert per prayer, Ramadan view and Suhoor alarm, jamaat times, reminder before prayer (default off **(my call)**), calculation method, Asr school, minute adjustment per prayer (±30), avoid-time margins, Duha and Tahajjud reminders (default off), Hijri offset, location.

### First launch

Explain location, then ask "While Using" permission (or search a city). Ask Hanafi or Shafi (used for Asr time and the Guide). Ask for notification and alarm permission with a plain reason. Show Today.

## Look and feel

- Deep emerald, warm ivory, gold as a small accent. No patterns or mosque art.
- New York (system serif) for headings and large numbers, SF for lists, Amiri (OFL) or a system Arabic font for Arabic **(my call)**.
- Body text 17 pt, contrast at least 4.5:1.
- Liquid Glass only on system controls such as the tab bar, never on content. Check both ends of the system's glass transparency setting.

## Prayer times and location

- Library: [adhan-swift](https://github.com/batoulapps/adhan-swift) (MIT).
- Method default by country; India uses Karachi **(my call)**. User can change it.
- Duha: sunrise + 20 min to Dhuhr − 10 min.
- Avoid: sunrise to +20 min; Dhuhr − 10 min to Dhuhr; Maghrib − 20 min to Maghrib. Margins are editable **(my call** on the defaults; scholar to confirm).
- Tahajjud: last third of the night from Maghrib to the next Fajr.
- Location: Core Location. Reduced accuracy is enough for prayer times and Qibla bearing. City search with MapKit on submit; save the result with its time zone. A city chosen by hand stays until the user changes it. When using the phone's location, recheck when the app opens; if the phone has moved more than 25 km **(my call)**, update times and alerts and say so.
- Offline: times still work from coordinates or the saved city. City search needs internet.

## Religious review before the first release

A scholar confirms the avoid times, Duha, Tahajjud and their wording. Until confirmed, those rows and the amber line are hidden. Draft wording before Maghrib, also to be confirmed: "Avoid voluntary prayer. If you have not prayed today's Asr, pray it now."

## Suhoor and Iftar

- Settings has Ramadan view: Automatic, On or Off. Automatic never switches silently, because local moon sighting can differ from the Umm al-Qura date by a day.
- From 29 Sha'ban (app date) Today asks "Has Ramadan started where you are?" (Today, Tomorrow, Not yet), and the answer sets the offset. From 29 Ramadan it asks the same about Eid.
- Ramadan view and the Suhoor alarm stay on until the user confirms Eid, for at most 2 days past the calculated end. Suhoor alarms are scheduled through that margin.
- Today shows "Suhoor ends" (Fajr time) and "Iftar" (Maghrib time) above the timetable, No separate Imsak margin **(my call)**.
- The next-prayer card still counts down to the next prayer. When that is Fajr it is labelled "Suhoor ends", and when it is Maghrib, "Iftar" **(my call)**.
- Suhoor wake alarm: off until the user turns it on, default 45 minutes before Fajr, adjustable **(my call)**. It uses AlarmKit.
- Widgets use the same labels.
- The Maghrib alert serves as the Iftar alert.

## Jumu'ah time and reminder (first release)

The user types their masjid's name and Jumu'ah time in Settings. On Fridays, Today shows it under Jumu'ah, labelled "Jamaat", with an optional reminder (default 30 minutes before). It never changes the Dhuhr time or alert. It is hidden more than 25 km from where it was entered **(my call)**.

## Jamaat times

- The user types the jamaat times of one chosen masjid: each of the five prayers and Jumu'ah, as a clock time or as minutes after the adhan time **(my call)**. Start from a row in the Masjid tab, or type a name.
- Today shows the jamaat time under the prayer time, labelled "Jamaat". Optional reminder before jamaat, off by default.
- Jamaat times never change prayer times or prayer alerts.
- Show the date they were last edited. Hide them when the phone is more than 25 km from that masjid, or, for a typed name, from where they were entered **(my call)**.
- Stored on the phone only. No sharing between users.

## Alerts and Adhan

- Per prayer: **Alarm** (AlarmKit, rings through Silent and Focus), **Adhan notification**, **Beep**, **Silent notification**, or **Off**.
- Default: Alarm for Fajr, Adhan notification for the rest **(my call)**. If alarm permission is refused, fall back to a notification and say so.
- Alert clips are at most 29 seconds, CAF, in the app bundle.
- Tapping a notification opens the app and offers the full Adhan. The alarm has Stop and an Open button that does the same.
- iOS keeps at most 64 pending notifications. AlarmKit alarms are outside that count. Fill prayer alerts first, for at least 7 days, then reminders with what is left. Keep one slot for the "open the app" notice. Add only the soonest requests.
- Reschedule on every open, on settings or location change, and on time-zone or clock change. Background refresh is best effort; correct alerts must not depend on it.
- If the alarm limit is reached, keep the soonest alarms. "Alerts set until" shows the earlier of the alarm and notification end dates. Settings warns that alarms fail if the app is hidden or locked with Face ID.
- Schedule each alert as an exact instant. Show times in the saved city's time zone.
- One Adhan voice in version 1, so there is no voice picker **(my call)**.
- If the alarm test shows AlarmKit cannot play the custom sound, use the system alarm sound for Fajr. A Fajr alarm that rings matters more than the Adhan clip **(my call)**. If AlarmKit cannot ring reliably at all, stop and revisit the design.
- The full Adhan audio ships inside the app and plays offline **(my call)**.
- Audio must be licensed for redistribution by whoever holds the rights.
  - Any other recording needs written permission from its rights holder, and Fajr needs its own.
  - Possible for Fajr: [Fajr azan at Malmö Mosque](https://commons.wikimedia.org/wiki/File:Eid_al-Fitr_Fajr_azan_at_Malm%C3%B6_Mosque_-_19_August_2012.webm), Islamic Center Malmö, CC BY 3.0, after a listen.
  - Rejected: the "Prophet's Mosque" file by ejaz215 on Wikimedia Commons. Its embedded tags suggest a copied track, so the licence cannot be relied on.
  - Until a cleared recording exists, use the system sound.
- CC BY requires credit, a licence link and a note of changes, shown on a Credits screen in Settings.
- Do not use collections that give no licence from the rights holder.

## Nearby masjid

A fifth tab, Masjid **(my call)**, lists mosques near the saved or current location: name, distance and address. Each row also has an arrow pointing toward the mosque. Tapping one shows Directions, which opens Apple Maps for the route.

- Masjid search only. A search box finds a mosque by name or area; other places are not shown.
- MapKit has no mosque category. Run several queries (mosque, masjid, pallivasal, and Tamil and Urdu spellings) and merge duplicates. Drop a result only if its category is clearly unrelated, such as restaurant, store or school. Do not require a name match. Test against 20 known Chennai mosques before building the tab.
- The tab asks for temporary full accuracy. Without it, or with a chosen city, show distances as approximate ("from city centre" for a chosen city) and hide the arrow.
- The arrow uses the same compass heading as Qibla.
- Distance is in a straight line, so the road distance can be longer.

- Uses MapKit local search: free, no key. The search goes to Apple and needs a connection. Nothing is searched until the tab is opened.
- Offline or no results: say so and offer Retry.
- No congregation (iqama) times. Apple Maps does not provide them.
- How complete the results are in the owner's area is not yet tested.

## Widgets

![Icon, widgets and colours](assets/prayer-app-brand-widgets.png)

- Home Screen: small (next prayer, time, countdown) and medium (that plus the five times).
- Lock Screen: inline, rectangular and circular. The system sets their colours.
- Each reads the saved location and settings. A timeline holds several days of prayer changes and uses live countdown text. The app reloads timelines after any settings, location or Ramadan change.

## Icon, colour and images

- Icon: arch and sun, option A **(my call)**, built in Icon Composer.
- Light: ivory `#f6f2e9`, ink `#17221d`, muted `#55605a`, emerald `#0f4a37`, gold text `#7d6026`, warning `#8a4b08`.
- Dark: night `#07110e`, ivory text `#f1ebdc`, gold `#d3b470`.
- Text colours above measure at least 5.3:1 on their background. The warning colour is unreadable on emerald: on the card and in dark mode use a light amber, and pick a dark-mode muted colour, each at least 4.5:1.
- No photographs. SF Symbols for icons; the compass and arch are drawn in code.

## Hijri adjustment file (proposed, needs owner approval)

A small JSON file on GitHub Pages holds the Hijri day adjustment per country, for moon sighting announcements. The app fetches it at most once a day, keeps the last copy, and works without it. A user's own adjustment overrides it. Someone must update it each month. Prayer times need no remote file.

## Data and privacy

Settings and saved city stay on the phone. No account, analytics or server of our own. If the Hijri file is approved, GitHub receives an ordinary web request with no user data added. City search and place names go through Apple. Publish a privacy policy page before release.

## Testing and release checks

1. **First task:** on a real iPhone, prove that the Fajr alarm rings with Silent mode and a Focus on, with a custom sound, after the app has been closed for several days, find the real sound-length limit, check whether the sound repeats until stopped, check what happens when the app is hidden or locked, and find how many future alarms can be scheduled, which sets how long Fajr keeps ringing if the app is not opened.
2. Unit tests for times against saved AlAdhan results (within 1 minute), across seasons and several cities, including a high-latitude one. Use the same method, Asr school and high-latitude rule on both sides, and allow for the library's +1 minute on Dhuhr for Karachi. If no times can be calculated (polar regions), say so and schedule nothing.
3. Compare a full month, including summer, with the owner's mosque timetable.
4. Scholar review of rak'ats, Duha, Tahajjud, avoid times and key dates.
5. Check large text, VoiceOver, both appearances and the glass setting.

## Open with the owner

- The build plan is in `docs/superpowers/plans/2027-01-01-prayer-app.md`.
- **Scholar:** a name by about 10 January and answers by about 25 January (proposed).
- **iOS 26 minimum:** confirm the owner's iPhone runs it.
- **Mosque timetable:** needed early, to check the Karachi method and the Asr default.
- Adhan recordings, and approval of the name, icon, Masjid tab and Hijri file.
- Before building Today, sketch its busiest state (Ramadan with jamaat times). The current mockups lack the Masjid tab and the Duha, Tahajjud, Suhoor and jamaat rows.

## Left to the builder

Module layout, storage technology, animation details.
