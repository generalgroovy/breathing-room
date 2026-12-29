const nhsBreathing = ['NHS breathing guidance', 'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/'];
const structuredStudy = ['Box & sigh study (2023)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947/'];
export const techniqueNotes = {
  slow: {
    description: 'A slower, even rhythm. Five seconds in, five out, without holds.',
    guidance: 'Let the inhale arrive gently and the exhale leave without pushing. Breathe sooner whenever you need to. Six guide cycles per minute is an option, not a target for everyone.',
    evidence: 'Slow, equal breathing is studied, but no pace is universally best. This 5/5 guide is a simple adaptation: the linked trial used about 5.5 seconds each way, 10 minutes daily for four weeks, and found no advantage over its faster comparison for psychological outcomes.',
    links: [nhsBreathing, ['Slow-breathing trial (2023)', 'https://www.nature.com/articles/s41598-023-49279-8']],
  },
  gentle: {
    description: 'A gentle inhale with a little more time to breathe out.',
    guidance: 'Inhale for four seconds and let the exhale last six only if it feels easy. Keep your breath comfortable in size; you do not need to empty your lungs.',
    evidence: 'The 4/6 timing is this app’s adjustable starting point. A trial comparing longer versus equal exhales found no clear difference in stress reduction. A longer exhale is a preference, not an established better ratio.',
    links: [nhsBreathing, ['Exhale-ratio trial (2023)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10395759/']],
  },
  box: {
    description: 'Four equal steps, with optional pauses between breaths.',
    guidance: 'Breathe in for four, pause for four, breathe out for four, then pause for four. Breathe sooner if needed. “Adjust timing” lets you shorten or remove the pauses.',
    evidence: 'Four-second square breathing appears in NHS guidance. The research trial used five minutes daily and adjusted phase lengths to participants; four seconds is not a universal prescription.',
    links: [['NHS square-breathing guide', 'https://www.rnoh.nhs.uk/patients-and-visitors/patient-information-guides/relaxation-techniques-pain-management'], structuredStudy],
  },
  mindful: {
    description: 'Notice your ordinary breath. No timing to follow.',
    guidance: 'Notice where you feel your breath: perhaps at your nose or in the movement of your body. When attention wanders, gently return. Leave the pace and size of your breathing alone.',
    evidence: 'Mindful breathing is an attention practice, not a breathing-speed prescription. The timer offers a quiet space to practise; no particular session length guarantees a benefit.',
    links: [['NHS mindfulness guidance', 'https://www.nhs.uk/mental-health/self-help/tips-and-support/mindfulness/']],
  },
  sigh: {
    description: 'A gentle double inhale and an easy longer exhale, at your own pace.',
    guidance: 'Take a gentle inhale, then one small top-up only if comfortable. Let a longer exhale go without forcing. Take ordinary breaths whenever you like; there is no count or repetition target.',
    evidence: 'An adaptation of cyclic sighing, with no fixed seconds. The study used fuller breaths for five minutes daily over a month. This gentler version has not been separately tested and does not inherit the study’s results.',
    links: [structuredStudy, nhsBreathing],
  },
  custom: {
    description: 'Your own timing. Keep every breath comfortable.',
    guidance: 'Use “Adjust timing” to change the times. Pauses are optional. Let any cue pass or use Mindful for ordinary breathing with no pace to match.',
    evidence: 'These custom timings have no specific evidence claim. No medical or meditation standard makes one pace right for everyone, and the controls are not validated safety limits.',
    links: [nhsBreathing],
  },
};
