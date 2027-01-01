# Breathing Room product comparison

## Where 1.4.0 gets in the way

If five seconds feels too long, a shorter equal rhythm takes a trip through Custom. During a guided session, setup is disabled, including Remove holds. Both self-paced choices still draw attention to breathing. The first priority is to let people **leave the pace immediately**. Keep the remaining time, silence phase cues and leave Stop within reach, including in Focus mode.

## What to borrow and what to leave out

| Published feature | Design decision for Breathing Room |
| --- | --- |
| [Calm](https://support.calm.com/hc/en-us/articles/360000069973-Calm-Breathing-Exercises-How-to-Adjust-Speed-Timers-Haptics-Vibrations) offers selectable speeds and favourites. | Offer equal breaths of 3, 4 or 5 seconds each way, with no holds. Keep favourites on this device so a familiar setup is easy to recall without an account. |
| [Breath Ball](https://breathball.com/features/) offers live speed changes, spoken cues and adjustable text. | Give people a single action to leave guidance mid-session. Keep the action readable and usable with sound and animation off. |
| [Apple Watch Mindfulness](https://support.apple.com/en-gb/guide/watch/apd371dfe3d7/26/watchos/26) separates Reflect from Breathe. | Give sensory grounding its own entry. Also offer a quiet timer for people who want no prompts. |
| [VA Mindfulness Coach](https://ptsd.va.gov/appvid/mobile/mindfulcoach_app.asp) teaches skills and ways to handle common obstacles. | Put brief help beside each practice so newcomers can try it without completing a course. |
| [Breathe](https://play.google.com/store/apps/details?id=com.havabee.breathe) pairs custom patterns with a breath-hold test. [Prana Breath](https://play.google.com/store/apps/details?id=com.abdula.pranabreath) includes technique explanations and badges for holds. | Keep custom timing and explain what to do if a count feels awkward. Omit tests and rewards that could encourage someone to push through discomfort. |

## Sharing and privacy

Version 1.4.0 puts shared timing in the URL query, which can reach hosting logs. Use a [URL fragment](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment) for new links so the browser omits those settings from the server request. Keep older links readable. Settings remain visible in browser history and to anyone with the link. Exclude favourites, device preferences and progress from sharing.

## Evidence and limits

[NHS breathing guidance](https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/) emphasises comfort and unforced breathing. The three counts are convenience options. [NHS inform](https://www.nhsinform.scot/healthy-living/mental-wellbeing/breathing-and-relaxation-exercises/grounding-exercises) describes a multisensory grounding sequence. Breathing Room adapts that idea by letting people stay with one accessible sense or switch prompts manually.

This review compares published descriptions with the 1.4.0 source. It includes no hands-on competitor tests or clinical evaluation. See [evidence and limitations](HEALTH.md).
