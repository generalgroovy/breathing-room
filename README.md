# Breathing Room

**[Open Breathing Room](https://generalgroovy.github.io/breathing-room/)** · [Learn the code](LEARNING.md) · [Verification](QUALITY.md) · [Evidence and limitations](HEALTH.md) · [Six-app comparison](COMPARISON.md)

Choose guided breathing, notice your surroundings or take a quiet break. A single sun grows and shrinks over a still lake. It illustrates timing only. There are no accounts, scores, sensors, tracking scripts, remote fonts or runtime packages.

## Practise

1. Start with **Equal** at five seconds each way or choose a practice below. Pick **1**, **3**, **5**, **10** or **More** for any whole minute from 1 to 20.
2. Select **Start** when comfortable. The first three seconds let you settle in. Keep this page visible.
3. **Leave the pace** turns a guided session into a still, quiet timer. It keeps the original finish time, including any extra seconds for a whole cycle. **Start original guide** after stopping or finishing is an explicit new session.
4. **Pause** stops the cues. A guided resume repeats the current cycle starting with an inhale. A quiet timer keeps its exact place. The paused clock shows what will remain on resume. **Stop** ends the session and shows elapsed time.

| Practice | What the guide does |
| --- | --- |
| Equal | 3, 4 or 5 seconds each way without holds. Choose the most comfortable count. |
| Longer out | 4 seconds in and 6 out |
| Box | 4 seconds each for inhale, hold, exhale and hold. One requested minute ends at 01:04 to finish the cycle. |
| Grounding | Select Sight, Sound or Touch to try one prompt, with or without a timer. Switch whenever you want. |
| Quiet timer | A still scene with no prompts or pacing. Turn sound off for silence. |
| Mindful | A still timer for noticing ordinary breathing |
| Gentle sigh | A self-paced adaptation with an optional small second inhale and easy exhale. Ordinary breaths are always fine. |
| Custom | Opens **Adjust timing** or recalls the last distinct custom pattern. Select it again to edit. |

**Save favourite** keeps up to five practice and length combinations. Select a saved practice to recall it and choose **Saved** to remove it. Your sound and display choices stay separate.

Use **Adjust timing** for inhales and exhales of 2–6 seconds, holds of 0–4 seconds, or **Remove holds**. These bounds are product choices. Selecting a different rhythm or length while paused starts a fresh plan. Choosing the same plan or changing sound and display preserves progress.

The speaker controls sound. **Sound & display** offers a preview, two timbres, volume, a still option and optional phase seconds. Rising and falling tones mark the guided phases. Choose **Chime only at the end** to skip them. Self-paced practices use only a completion chime. The moon switches themes. The expand button hides setup for focus. Use it again or press Escape to return. Native controls support Tab, Space and Enter.

## Comfort and evidence

Keep each breath comfortable and unforced. Ignore any cue, pause or stop if uncomfortable. See [NHS guidance](https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/), [NCCIH's review of relaxation techniques](https://www.nccih.nih.gov/health/relaxation-techniques-what-you-need-to-know) and [the research notes](HEALTH.md). Breathing Room has no clinical evaluation or professional medical review. It cannot assess your breathing, suitability or health outcomes. The default minute is a convenient introduction. The app makes no claim that a particular ratio, slower pace or longer hold is better for you.

## Privacy and recovery

**Share** copies a URL with the practice and length. When clipboard access fails, select the link in the dialog. Anyone with the URL can see those settings. New links put the settings in a [URL fragment](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment). Browsers omit that part from the request to the host. Browser history can still contain it. Older links using a query can reach hosting logs. Favourites, device choices and progress are excluded.

Incoming sessions open as drafts. **Save as mine** keeps a draft locally. **Use my settings** discards it without writing over settings from another tab. A failed save keeps the draft link available. Editing a draft updates its URL without replacing your saved practice. Missing optional holds in older links default to zero. A saved, unversioned Easy 3/3 starter migrates to 5/5 once. Explicit 3/3 links retain their timing.

Settings and one custom rhythm use local browser storage per site. The portfolio and GitHub Pages therefore have separate settings. Restricted storage may keep changes only for the current page. Reset restores defaults, including system theme, and keeps favourites. Remove each saved favourite separately. Refreshing closes the current session. There is no session history.

The [Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) and a frame-gap check pause interrupted sessions. The app only asks for a [screen wake lock](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API) during visible practice. Browsers and devices may deny or revoke it. Sound depends on browser permission and device output. There is no background guidance, guaranteed offline reload or service worker.

## Run and verify

Use Node.js 22 or newer. The core test suite, server and build need no install.

```sh
npm run dev
# Open http://127.0.0.1:8780/
npm test
npm run check
npm run build
```

In PowerShell use `npm.cmd` if script policy blocks `npm.ps1`. For another loopback port use `npm run dev -- --port 8781`. See [the rebuild guide](LEARNING.md) for the architecture, debugging, exercises and an optional Playwright browser pass.

The build replaces only this checkout's generated `dist/` and includes the 13 files in [the runtime allowlist](scripts/runtime.mjs). No tests, documentation or local settings ship. The pinned [Pages workflow](.github/workflows/pages.yml) runs tests, syntax checks and the build before deploying pushes on `codex/initial`. Pull requests only run checks. Manual deployments use that same branch. The separately hosted [portfolio copy](https://generalgroovy.web.app/play/breathing-room/) is a pinned static snapshot with its own publication process.
