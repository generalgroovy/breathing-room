# Release checks

## 1.5.0 — more ways to practise and an immediate exit from pacing

Baseline **7fd8976** on `codex/initial`. The [six-app comparison](COMPARISON.md) and [evidence review](HEALTH.md) explain the scope. The tests below check software behavior.

| Check | 1.4.0 | 1.5.0 local candidate |
| --- | --- | --- |
| Unit tests | 91 | 103, including 12,500 guided round trips in one test |
| Equal, hold-free counts available without custom entry | 5 seconds | 3, 4 and 5 seconds each way |
| Practices independent of breath attention | 0 | Grounding and Quiet timer |
| Leave a guided hold without stopping the clock | Unavailable | Keeps the advertised end and cancels phase cues for the rest of the run |
| Delayed first frame on a 2-second inhale | Could leave just 1 ms | Starts a full inhale when over 20% late |
| Local recall | Last custom timing | Last custom timing plus five favourite practices with lengths |
| Shared draft dismissal in another tab | Could replace a newer saved duration | Restores the latest saved choices without writing |
| Uncompressed runtime | 13 files, 96,395 bytes | 13 files, 118,657 bytes |
| Practice-card mutations in 600 frames | 628 total, 16 content | 628 total, 16 content |

### Method and limitations

- Node 24, Chrome 159, Edge and Playwright. [Browser regressions](scripts/browser.cjs) use real controls with deterministic frame timestamps. They cover switching senses, preserving the original finish during a quiet remainder, disabling cues, scroll-away exits, keyboard focus, rejected saves, mute retention under quota failure, two tabs and same-document links. Audio assertions in the new scenarios observe cue requests. They cannot establish speaker output or perceived loudness.
- A separate muted real-time Chrome run reported 12 alternating inhale and exhale cues and 01:00 elapsed. It reached completion about 63.1 seconds after the start gesture, including the three-second preparation. This is one observation on one computer.
- Seven targeted axe scans reported no violations in the tested states, including an active hold, a quiet remainder, a paused session, grounding, scrolled controls and dark mode. Eleven viewport and text-size combinations from 320 to 1,366 CSS pixels wide showed no horizontal document or control overflow. The enlarged samples changed the root text size. These checks cover selected states and rules. They do not establish accessibility conformance, TalkBack behavior or user comfort.
- A missed transition can pause a busy device. The one-fifth threshold is a software tolerance. The counts, time bounds and comfort controls have no clinical validation. Priority follow-ups are hands-on accessibility sessions, review with a qualified clinician and usability testing with people who find breathing cues uncomfortable.


## 1.4.0 — recoverable practice and private links

Local baseline **5aec853** on `codex/initial`. The two hosted copies matched all nine starting files. The repository history records why a single timing circle, optional counts and comfort-led language matter. The new scene keeps the cue singular and the lake stationary. No new breathing protocol was added.

| Check | Before | 1.4.0 candidate |
| --- | --- | --- |
| Node test cases | 74 | 91, including 12,500 guided link round trips within one test |
| Guided duration options directly available | 5 | 20, with four quick choices |
| Pause at 17 seconds of a 5/5 session, desktop and setup displays | 00:43 and 00:50 | Both show 00:50 on resume |
| Choosing the current rhythm while paused | Reset to idle | Stays paused |
| Incoming 5/5 link without holds over saved Box | Retains both old holds | Zero holds and a temporary draft |
| Practice-card mutations in 600 frames | 6,602 total, 3,602 content | 628 total, 16 content |
| Selected preset timing contrast, light theme | 4.25 to 1, axe violation | Clears the 4.5 to 1 threshold |
| Uncompressed runtime | 9 files, 74,359 bytes | 13 files, 96,395 bytes |

### Method and acceptance

- Node 24 on Windows. The standard checks have no package dependencies. The release workflow separately uses Node 22. Inspect an individual run for its actual CI and deployment results.
- [Browser harness](scripts/browser.cjs) with Playwright 1.57.0 on Chrome 159 and Edge 159. Each used a fresh context. It covers exact and interrupted timers, a gap over two seconds, duplicate hiding events, reduced motion, validation, custom timing recovery across reload, pause retention, late clipboard refusal, dialog fallback, focus and keyboard actions.
- For the mutation comparison, start muted, dispatch three one-second preparation ticks, then sample the practice card with a MutationObserver during 600 animation callbacks at 1,000 / 60 ms from the same base timestamp. The regression budgets are under 1,000 total mutations and under 50 non-attribute mutations. These counts measure DOM changes. They cannot establish an energy or frame-rate improvement.
- In a separate Chrome run using real time, the muted default guide displayed six inhale/exhale pairs and reached natural completion after the three-second preparation and one minute of practice. A separate interrupted run paused after a frame gap. That behavior is intentional.
- Checked idle layouts at 17 viewport sizes from 280 to 1,920 CSS pixels wide, including 844 × 390 landscape. No horizontal document overflow. The main start button fit in the first viewport. Visually inspected desktop, mobile, paused and dark focus layouts.
- axe-core 4.11.0 with WCAG A/AA tags through 2.2. The baseline had a selected-timing contrast violation. No violations were reported in the tested light desktop, light mobile, paused dark, expanded light and dark settings, or dark focus views. Automated scans cover a subset of accessibility requirements.
- No physical phone, native screen reader, real lock-screen transition, listening comfort, medical review or clinical outcome was verified. Visibility loss and clipboard failures were simulated. Audio unit tests use a controlled context. The two desktop browsers share the Chromium engine.

### Design and engineering references

- [Breathly](https://breathly.app/) centres the exercise after choosing a technique. [Breath Ball's editor](https://breathball.com/breathing-exercise/basics/how-to-add-your-own-breathing-exercises/) makes repeatable patterns useful. Breathing Room uses one recalled custom rhythm and a voluntary focus view to keep the first action simple.
- The [W3C guidance on text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [control contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) informed the updated text and form colors.
- [NHS guidance](https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/) supports comfortable, unforced practice with optional counting. A [controlled trial of breathing speed](https://www.nature.com/articles/s41598-023-49279-8) found no significant advantage of its slower condition for the primary stress outcome. The app keeps flexible timings and does not rank speeds or track performance.
- [Animation frame timestamps](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) and [page visibility changes](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) support separate handling of ordinary late frames and observed interruptions.

## Historical checks

## 1.3.0 — direct controls and session states

The interface uses a single breathing circle, flat surfaces and specific labels: Adjust timing, Safety & evidence, Paused, Session complete and Session stopped. Decorative rings and slogans were removed. Existing technique timing, research links, comfort guidance, optional pauses, audio cues and reduced-motion behavior are unchanged.

All 74 automated tests, module checks and the nine-file build pass. Rendered acceptance and exact public-file verification are recorded separately in the release evidence for 10 October 2026.

## 1.2.0 — technique selection and research context

Checked on 8 October 2026. The earlier results below are preserved as historical evidence.

The candidate defaults to Slow & even (5 seconds in / 5 seconds out), with visible Longer out, Box, Mindful and Gentle sigh choices. Mindful is unpaced observation; Gentle sigh is explicitly a self-paced adaptation with no phase-second prescription or claim to reproduce the original research protocol. The chosen technique has its own Guide & research section. The one-minute starting duration remains independent of technique.

- **74 automated tests pass:** 30 model, 23 session, 11 audio and 10 screen wake-lock tests. New cases cover the exact legacy migration, preserving explicit timings, versioned settings and the two self-paced practices. Existing interruption, completion and cue-cancellation checks pass.
- Nine module syntax checks, runtime references, unique IDs, relative manifest checks, whitespace checks and the nine-file build pass.
- Real-browser checks covered all five choices, their selected state and technique-specific guidance. Mindful completed a one-minute timer with a stationary orb and no phase count. Gentle sigh used the same unpaced display with its distinct instructions and immediate Stop. Box could be paused and its holds removed, restoring input focus.
- Slow & even completed a full one-minute guided session at 5/5 and displayed the natural completion state after its final exhale.
- The browser's existing Easy preferences migrated to 5/5 with an explanatory notice. A deliberately opened 3/3 link stayed at 3/3 after saving and returning without query parameters. A link with `pacing=own&practice=sigh` correctly selected Gentle sigh; preset buttons returned to guided mode.
- Copying reported success and the URL construction was independently reviewed. The automation clipboard reader returned a stale prior link, so this run does not establish native clipboard correspondence.
- Keyboard activation selected Longer out. At 320 × 780, the page had no horizontal overflow and all five controls remained readable and at least 60 pixels tall. The desktop layout at 1280 × 900 kept the primary action and technique choices visible. No browser console errors or warnings appeared in the checked flows.
- Independent model/controller and interface review found no remaining consequential defect. Own-mode summaries avoid division by zero; a migration save failure keeps its storage warning visible.

The publishing workflow repeats the software checks before deployment. Public file correspondence and live smoke checks are recorded separately at release time; software evidence does not establish clinical or physical-device acceptance.

The source review is recorded in [HEALTH.md](HEALTH.md), checked 2026-10-08. Professional medical review, clinical evaluation and physical-device acceptance remain unperformed unless independently documented; software checks do not establish those outcomes.

## 1.1.0 — historical comfort and pacing refinement

Checked on 8 October 2026. The 1.0.0 results below are preserved as historical evidence; the checks here cover the updated implementation.

The update changes the default to one minute of Easy (3 seconds in / 3 seconds out), adds an unpaced Own rhythm option, moves Box into optional customization, and reduces custom inhale/exhale limits to 2–6 seconds. Phase seconds become optional. The visual guide uses smoother movement, and Breathe freely stops cues and freezes the guide. Editing a paused rhythm resets a new session.

- **67 automated tests pass:** 23 model, 23 session, 11 audio and 10 screen wake-lock tests. New cases cover unpaced timing, absence of prescribed phases, unchanged elapsed time on unpaced resume, updated preference bounds and smooth visual turning points.
- Nine module syntax checks, runtime references, unique IDs, relative manifest checks and the nine-file build pass.
- Real-browser sessions completed one minute each in Own rhythm and the new Easy guided mode. Own rhythm showed a stationary orb, no phase number and no guided cycle count. Optional phase seconds worked in Guided.
- Breathe freely froze the current orb size and enabled timing edits. A changed rhythm prepared a fresh session with an explicit notice. An invalid paused edit blocked Resume and focused the input; Stop remained immediately usable.
- Box stayed under customization. Remove holds cleared both hold fields and restored keyboard focus. Previously stored preferences restored, old 10-second link values became the current 6-second maximum, and Own rhythm links exported only pacing and duration.
- Independent code review checked mode-specific sound wording, own-mode continuation after optional audio interruption, cue cancellation, keyboard recovery and preparatory opacity transitions.
- A 320-pixel mobile viewport showed no horizontal overflow. The initial action and pacing choice remained accessible with touch-sized controls.

The publishing workflow repeats the software checks before deployment. Public file correspondence and live smoke checks are recorded separately at release time; no clinical inference follows from a matching file or successful deployment.

[HEALTH.md](HEALTH.md) records the sources checked on 8 October 2026 and the design rationale. This is a source-based product review, **not professional medical review or clinical validation**. No check in this file establishes medical safety, a therapeutic dose or health benefits for an individual.

## 1.0.0 — historical release checks

Checked on 8 October 2026. These checks establish implementation behavior, not medical effectiveness.

### Automated checks

- 58 passing Node tests: settings and whole-cycle plans (17), session timing and interruptions (20), audio envelopes and cancellation (11), screen wake-lock lifecycle (10).
- Nine module syntax checks, module/runtime references, unique HTML IDs, and repository-relative manifest checks pass.
- Explicit build contains nine runtime files. Tests, documentation and Git data are excluded.
- Preview server checks cover byte correspondence, content types, HEAD, method rejection, private/traversal path rejection and Host validation.
- Independent review covered session recovery, asynchronous audio/wake-lock cancellation, storage failure notices and completion focus.

### Browser checks

Performed in a Chromium-based browser using the real controls:

- A one-minute gentle session completed its six full breaths and showed the completion state.
- Pause/resume repeated the current breath from its inhale after a three-second preparation.
- Box rhythm, optional holds, early finish, live sound toggle, cue preview and still display worked.
- Custom timing fields updated the rhythm summary; empty required fields prevented starting and focused the invalid field.
- A custom shared rhythm loaded correctly, including a two-minute length; copying the session link reported success.
- Settings persisted across reload, and Reset restored the gentle defaults.
- Layouts at 320 × 780, 390 × 844 and 1280 × 900 had no horizontal overflow. Phone inputs use 16px text, and the first action remains prominent.
- Final integrated browser session produced no console errors or warnings.

### Acceptance boundaries

Physical iOS/Android touch, speaker volume, listening comfort and assistive-technology behavior still need real-device use. Screen wake locks are best effort; their availability and revocation depend on the browser and device. The test browser kept its document visible when its panel was hidden, so an actual phone lock/background transition was not reproduced there. Interruption handling is covered by clock and resource-lifecycle tests and code review.

There is no guaranteed offline reload or lock-screen/background audio. The app has not been clinically evaluated. Health copy links to NHS, NCCIH and primary research and avoids prescribing a supposedly optimal rhythm.

The publishing workflow must pass these checks before Pages deployment. A successful deployment alone does not establish physical-device or health outcomes.
