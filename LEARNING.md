# Rebuild Breathing Room

Breathing Room is a small browser instrument for timing an optional practice. The domain problem is to keep a visual, an optional sound and an accessible label in agreement, even when frames are late or the page disappears. Nothing measures the user's breath.

## Reading order and architecture

Read one row at a time. Open the corresponding test alongside each module.

| Order | Files | Question to answer |
| --- | --- | --- |
| 1 | [model.mjs](model.mjs), [model tests](tests/model.test.mjs) | Which phases exist and what is happening at a given elapsed time? |
| 2 | [session.mjs](session.mjs), [clock tests](tests/session.test.mjs) | Which intervals count, and what can restart? |
| 3 | [preferences.mjs](preferences.mjs), [preference tests](tests/preferences.test.mjs) | Which values can cross a URL or survive reload? |
| 4 | [index.html](index.html), [styles.css](styles.css), [lake.svg](lake.svg) | Which elements stay visible, and which one actually moves? |
| 5 | [view.mjs](view.mjs), [techniques.mjs](techniques.mjs) | When should text, progress, announcements or guidance change? |
| 6 | [app.mjs](app.mjs) | Which user gesture or browser event owns each side effect? |
| 7 | [audio.mjs](audio.mjs), [screen.mjs](screen.mjs), [audio tests](tests/audio.test.mjs), [screen tests](tests/screen.test.mjs) | What happens when an asynchronous operation finishes too late? |
| 8 | [scripts/](scripts/), [Pages workflow](.github/workflows/pages.yml), [package.json](package.json) | Which files can the server expose and which checks gate publication? |

```text
device preferences ─┐
URL draft ──────────┼→ app.mjs → normalizeSettings → createPlan
user inputs ────────┘      │                          │
                           │   prepare / tick / pause / finish
                           │                          ↓
                           │                     SessionClock
                           │                          │ frameAt(plan, elapsedMs)
                           │                          ↓
                           ├→ render(snapshot) ←── snapshot
                           │         │
                           │         ├→ controls, text, sun, progress
                           │         └→ phase changed? → optional audio cue
                           └→ acquire or release screen lock, cancel pending sound
```

Native ES modules keep this small app inspectable in DevTools. All runtime code is local. The browser provides HTML forms and dialogs, Web Audio, localStorage, animation frames, media queries and a best-effort wake lock. Node provides the development server, assertions, test runner and file copying. The optional browser harness uses Playwright. [icon.svg](icon.svg) and [manifest.webmanifest](manifest.webmanifest) provide launch metadata.

## Trace a session

1. The module script in `index.html` runs after HTML parsing. `app.mjs` reads a bounded storage record, migrates the old starter if necessary, parses a separate link draft, creates a plan and clock, wires controls, then calls `showTheme` and `showSetup`.
2. `createPlan` converts integer seconds into ordered, half-open intervals `[startMs, endMs)`. Zero-length holds disappear. A guided plan rounds up to whole cycles. A self-paced plan has no phases or cycle count and uses the exact requested duration.
3. Start initiates audio within the gesture, requests a visible screen lock, prepares the clock and schedules a frame. The visual never waits for a permission promise. Three seconds of preparation precede practice.
4. Each animation callback samples the clock. A [frame timestamp](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) is a monotonic time sample. Counting frames would give different durations at different refresh rates.
5. The view moves the sun only for guided movement. It updates time text by second and other content by phase or status. A cycle number plus phase ID identifies a cue. Repainting for a volume change cannot retrigger it. The progress bar is deliberately coarser than the animation.
6. `settle` releases the lock, cancels the loop and stops cues or plays the ending chime. Hiding the page and a second late event share the frozen snapshot. Returning to the page never starts practice automatically.

### Worked example

For a one-minute Box session, four phases of four seconds give a 16,000 ms cycle. The plan lasts `ceil(60,000 / 16,000) × 16,000 = 64,000` ms. At 21,500 ms of practice the second cycle is 5,500 ms old. The current phase is the hold after inhalation. Its progress is `1,500 / 4,000`. The expanded sun stays still.

Pausing here preserves `elapsedMs = 21500` and exposes `resumeMs = 16000`. Both resume displays show `00:48`. Stop now reports 21 whole seconds. Resume instead starts a new preparation, then an inhale at 16,000 ms. This repeats the partial cycle deliberately. **Leave the pace** switches the clock to a phase-free plan while retaining the 64,000 ms finish. Pausing then resumes at exactly 21,500 ms. The view uses quiet copy, clears counts and the sun’s expansion, and never issues another phase sound in this run. The controller retains the original setup for a deliberate new start.

```js
// In the module console of a running preview
const { createPlan, frameAt } = await import('./model.mjs')
const plan = createPlan({ preset: 'box', minutes: 1 })
console.log(plan.cycles, plan.durationMs, frameAt(plan, 21500).phaseId)
// 4 64000 holdIn
```

### Invariants worth testing

- `frameAt` uses division and remainder to find the cycle, then examines at most four phases. The cost is independent of session length. The half-cosine easing changes only expansion. Use a linear curve if constant visual speed becomes more important than gentle turns.
- `idle → preparing → running → complete` is the uninterrupted path. Preparing and running can pause. Paused can prepare or stop. Different plans return to idle. Starting after completion begins at zero.
- A gap **greater than** 2,000 ms pauses at the previous reliable sample. A shorter gap can also miss a cue. If more than one fifth of the next phase would be lost, pause before that transition. Give a late first inhale a full start. The threshold is an engineering choice and can pause a busy foreground device.
- Pausing while preparing cannot manufacture elapsed practice. Completed time rounds down to whole seconds. A remaining countdown rounds up.
- `SoftAudio` voices are oscillators with gain envelopes. An epoch counter invalidates late unlocks. `StayAwake` also drops late requests and releases any stale sentinel. Removing a pending promise from a variable alone cannot cancel its eventual effects.
- A blocked sound start leaves a usable visual guide. Losing active phase audio pauses guided practice. Ending-only and self-paced sessions can continue without the chime.

## Settings, sharing and privacy

The existing `breathing-room.settings.v1` key holds a flat record with normalized numeric times, practice and display preferences, plus `theme` and a four-field `custom` slot. The storage key and internal `settingsVersion` serve different purposes. Migration must run before link loading. Changing device options merges the changed field into a fresh record when available. Concurrent writes to the whole plan are still last-writer-wins.

A link such as `?inhale=3&exhale=5` opens a one-minute draft with zero holds, even over saved Box settings. `readLink` rejects missing or duplicate essentials and flags clamped values. A duration edit updates the draft URL. Save commits the plan, while dismissal restores local choices. `sessionURL` emits a fresh fragment such as `#session=pacing=own&practice=grounding&minutes=3`. It shares a canonical `practiceKey` format with the separate `breathing-room.favourites.v1` list. URLs can appear in history. Same-document fragment changes load a new draft only when a session is idle or finished. Dismissal reads fresh preferences without writing. A failed write retains the draft and any unsaved mute choice. The app has no user database or practice log.

## Run, debug and check

From the repository root with Node 22+ run `npm run dev`, then open [the loopback app](http://127.0.0.1:8780/). Use `npm.cmd` on Windows if needed. No package install is required for these checks.

```sh
node --test tests/session.test.mjs
node --test --test-name-pattern="legacy" tests/preferences.test.mjs
npm test
npm run check
npm run build
```

Set breakpoints in `start`, `SessionClock._sample`, `frameAt`, `createView().render` and `settle`. Inspect the snapshot before resuming execution. A long debugger stop can itself cause a gap pause. For exact boundaries, copy the explicit timestamps in the clock tests. In DevTools emulate reduced motion, block storage, inspect the Accessibility tree and check the Network tab for local-only runtime files.

The optional [browser regression](scripts/browser.cjs) uses a separate Playwright install. Start the server in another terminal. This PowerShell example uses an existing Chrome installation.

```powershell
$qa = Join-Path $env:TEMP 'breathing-room-browser'
npm.cmd install --prefix $qa --no-save --ignore-scripts playwright@1.57.0
$env:NODE_PATH = Join-Path $qa 'node_modules'
$env:CHROME_EXE = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm.cmd run browser
```

Set `ORIGIN` to an alternative preview URL ending in a slash. The script uses a fresh browser context, drives actual controls, substitutes deterministic frame timestamps for timing checks, and simulates visibility and clipboard failures. Its mutation counter is a regression budget for DOM work, not an energy measurement. [QUALITY.md](QUALITY.md) separates browser, simulated and untested behavior.

## Modify and rebuild in stages

Each stage doubles as an exercise. Verify it before moving on.

| Stage | Implement or change | Independent acceptance check |
| --- | --- | --- |
| 1 | Rebuild settings normalization and `createPlan`. | Box yields 4 cycles and 64 seconds. Mindful yields exactly 60 seconds with zero phases. |
| 2 | Implement `frameAt` and a plain-text phase display. | Default phase at 4,999 ms is inhale. At 5,000 ms it is exhale. At 10,000 ms cycle 2 begins. |
| 3 | Add the clock, then connect a single animation loop. | Pause from a hold and resume with an inhale. A late tick after hiding does nothing. Clock tests pass. |
| 4 | Render the sun, still mode, countdown, progress and keyboard controls. | With reduced motion enabled the transform stays fixed after two seconds, while phase seconds still change. |
| 5 | Add storage and sharing. | The 12,500 combinations of four timing fields and 20 durations round-trip. No sound or display fields appear in the link. |
| 6 | Add audio and wake locks with injectable factories. | Resolve a pending request after Stop. No cue plays and the late lock is released exactly once. |
| 7 | Add grounding, quiet continuation and favourites. | Change the sense manually. Leave a hold, pause and resume with the original finish intact and no more phase cues. Block storage and verify a draft still reloads. |
| 8 | Rebuild the allowlisted server and release. | A new module missing from `scripts/runtime.mjs` fails the reference check. A clean build excludes tests and Git metadata. |

**Common edits.** To adjust an existing rhythm, change the matching `PRESETS` entry, its HTML summary, technique note and boundary tests together. Reassess the evidence before changing guidance. For a new self-paced practice also update `SELF_PACED`, view names, status copy, evidence and the selector. To change only the artwork, edit `lake.svg` and the sky variables in CSS, keeping the sun's centre clear in light and dark modes. To adjust envelopes, start in `cueSpec` and verify scheduling, cancellation and real output separately.

**Trade-offs.** Native browser APIs keep deployment small. They cannot guarantee background audio, screen locks or offline reloads. A service worker would add cache versioning and update coordination across the two hosting paths. Five local favourites support quick recall without collecting session history. They cannot sync across browsers or devices.
