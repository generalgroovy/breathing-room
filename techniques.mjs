const nhsBreathing = ['NHS breathing guidance', 'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/'];
const structuredStudy = ['Box & sigh study (2023)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947/'];
const mindfulness = ['NHS mindfulness guidance', 'https://www.nhs.uk/mental-health/self-help/tips-and-support/mindfulness/'];
const equal = seconds => ({
  description: `An even rhythm without holds. ${seconds} seconds in and ${seconds} seconds out.`,
  guidance: 'Keep each breath an ordinary size. Let the exhale leave without pushing. Breathe sooner whenever you want.',
  tip: 'If matching the count feels like work, try another count or choose Mindful to drop the timing.',
  evidence: 'The counts are options for comfort. A four-week trial found no clear stress advantage for about 5.5 compared with 12 breaths per minute. It did not test these three buttons.',
  links: [nhsBreathing, ['Breathing-speed trial (2023)', 'https://www.nature.com/articles/s41598-023-49279-8']],
});

export const techniqueNotes = {
  slow: equal(5), even: equal(4), easy: equal(3),
  gentle: {
    description: 'A gentle inhale with a little more time to breathe out.',
    guidance: 'Inhale for four seconds and let the exhale last six only if it feels easy. You can leave air in your lungs.',
    tip: 'If the exhale feels too long, choose Equal or use Leave the pace during your session.',
    evidence: 'The 4/6 timing is adjustable. A trial comparing longer and equal exhales found no clear difference in stress reduction.',
    links: [nhsBreathing, ['Exhale-ratio trial (2023)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10395759/']],
  },
  box: {
    description: 'Four equal steps, including two optional pauses.',
    guidance: 'Breathe in for four, pause for four, breathe out for four, then pause for four. Breathe sooner whenever you need to.',
    tip: 'Never strain to finish a hold. Choose Remove holds before starting or Leave the pace during your session.',
    evidence: 'Four-second square breathing appears in NHS guidance. The research trial used five minutes daily and adjusted phase lengths for each participant.',
    links: [['NHS square-breathing guide', 'https://www.rnoh.nhs.uk/patients-and-visitors/patient-information-guides/relaxation-techniques-pain-management'], structuredStudy],
  },
  mindful: {
    description: 'Notice your ordinary breath without changing it.',
    guidance: 'Notice the air at your nose or the movement of your body. When attention wanders, gently return.',
    tip: 'If focusing on your breath feels unsettling, stop or try Grounding to notice your surroundings.',
    evidence: 'Mindfulness is an attention practice. Experiences vary and some people feel worse. No particular session length guarantees a benefit.',
    links: [mindfulness],
  },
  sigh: {
    description: 'A gentle double inhale and an easy longer exhale, at your own pace.',
    guidance: 'Take a gentle inhale, then one small top-up only if comfortable. Let a longer exhale go without forcing.',
    tip: 'Skip the top-up or return to ordinary breathing whenever you like. There is no repetition target.',
    evidence: 'The cyclic sighing study used fuller breaths for five minutes daily over a month. The effect of this gentler adaptation is unknown.',
    links: [structuredStudy, nhsBreathing],
  },
  grounding: {
    description: 'Choose one detail in your surroundings. You can use the prompts with or without the timer.',
    guidance: 'Pick Sight, Sound or Touch. Notice one thing available to you now. The prompt stays until you switch it.',
    tip: 'Skip any sense that feels unhelpful. There is no sequence to finish. You can stop at any point.',
    evidence: 'This is a short adaptation of a sensory grounding exercise. The prompts and timing here have not been clinically tested.',
    links: [['Oxford Health grounding guide', 'https://oxfordhealth.nhs.uk/camhs/self-care/sleep/relaxation/ground-yourself/'], mindfulness],
  },
  quiet: {
    description: 'A timed break with a still scene and no instructions.',
    guidance: 'Choose a length and start when ready. Pause and resume keep your place.',
    tip: 'For complete silence, turn Sound off. Otherwise a chime can mark the end.',
    evidence: 'This is simply a timer. Choose a length that suits you. Short exercises have mixed results across studies.',
    links: [['Review of brief exercises (2024)', 'https://pubmed.ncbi.nlm.nih.gov/38933581/']],
  },
  custom: {
    description: 'Your own timing. Keep every breath comfortable.',
    guidance: 'Use Adjust timing to change the seconds. Set either hold to zero to leave it out.',
    tip: 'If the pace feels awkward, use Leave the pace to finish with a quiet timer. Stop if uncomfortable.',
    evidence: 'Custom timings have no specific evidence claim. The controls are product limits and cannot establish a safe pace for you.',
    links: [nhsBreathing],
  },
};
