# Yamaji N5 · Phase 7A

First Steps, はじめの一歩, is live as public early access with 14 units and 89 nodes. Production enables it through `YAMAJI_N5_FIRST_STEPS_RELEASE`. The updated Android app offers First Steps in Learn alongside Japanese Foundations. Older builds retain the original catalogue entry and saved progress. The release uses the existing lesson player and retains the recording and review requirements for verified assessment.

## Curriculum inventory

The [complete inventory](./n5-section-one-inventory.json) lists all 89 node titles, identifiers, teaching blocks, introduced kana and vocabulary, authored item IDs, assessment parts, and listening dependencies. It also contains the full kana coverage, vocabulary and audio manifests, including pending reviews. Generate it from `supabase/functions/api/services/course/firstSteps/sectionAudit.ts`.

| Batch | Units and nodes | Authored items | Audio-dependent items |
| --- | --- | ---: | ---: |
| Phase 5 | 1–2, nodes 1–12 | 140 | 46 |
| 7A.1, basic hiragana | 3–6, nodes 13–36 | 491 | 133 |
| 7A.2, sound patterns | 7–9, nodes 37–54 | 547 | 186 |
| 7A.3, basic katakana | 10–12, nodes 55–74 | 559 | 174 |
| 7A.4, advanced katakana | 13, nodes 75–83 | 447 | 115 |
| 7A.5, practical communication | 14, nodes 84–89 | 228 | 23 |
| **Total** | **14 units, 89 nodes** | **2,412** | **677** |

There are 2,288 learning objectives, 65 authored instructional activities containing 431 teaching blocks, and 141 vocabulary and expression entries. The vocabulary inventory records display form, standard spelling, meaning variants, homophone notes where applicable, linked audio, and assessed intents. オレンジ appears as a supported preview in Unit 12 and becomes independently assessed after ジ is introduced in Unit 13.

| Family | Authored items |
| --- | ---: |
| A · Reading recognition and decoding | 276 |
| B · Character recognition | 699 |
| C · Audio recognition | 447 |
| D · Typed recall and written transformation | 480 |
| E · Vocabulary recognition and meaning | 95 |
| F · Vocabulary recall | 31 |
| G · Vocabulary listening | 20 |
| H · Dictation | 127 |
| I · Written contrasts and timing | 52 |
| J · Contextual application | 45 |
| Original Phase 5 families | 140 |

Written coverage includes 46 basic and 25 modified characters in each script, 33 contracted combinations in each script, and 12 extended katakana combinations. The timing lessons separately teach small っ and ッ, smaller Y kana, common hiragana long-vowel spellings and katakana ー. The U6 and U12 checkpoints cover written recognition and native-text recall for every basic character. The named checkpoint parts show written coverage and pending listening coverage separately. Japanese transcription keeps kana size, voicing and vowel length. English answers can earn semantic evidence for a meaning objective.

The inventory's per-node intents identify the decoding, contextual reading, sound recognition, comprehension, and dictation activities. Practical communication includes five greeting situations, eight polite expressions, three original signs and label scenes, five short dialogues, four response scenarios, and four optional shadowing prompts. Directory and café stimuli display the Japanese labels during the questions. Listening transcripts and translations are shown in feedback. Preview speech uses the device voice for each role.

## Progress and assessment

The course key remains `japanese-foundations-first-steps`. Version 2 adds units and preserves the original 12 node targets, 140 item IDs and existing kana concepts. Existing First Steps version 1 sessions resume with their original definition and snapshotted answers. The published course remains at version 3 with 39 lessons, 12 checkpoints and one final. The production count increases by zero.

The migration `20261209000008_first_steps_coverage.sql` allows up to 256 activities in course-scoped sessions. The 24-activity limit still applies to Smart Practice. Checkpoints retain their exact pending assignment, option order and recorded response across interruptions. A focused retry selects the missing objectives and carries forward prior demonstrations. The First Steps section assessment uses same-edition evidence from earlier successful checkpoints for eligible basic recognition and recall, retaining a representative sample and the authored contrast items.

Five placement entry points cover basic hiragana, modified hiragana, basic katakana, modified katakana, and section readiness. Placement can credit earlier kana instruction when the applicable forms were demonstrated. Where a writing lesson requires typed recall, placement also checks native-input recall. Vocabulary, listening and other lesson types keep their own completion requirements.

Practice uses the Phase 6 evidence model. A repeated directional visual mistake can select an authored comparison for め and ぬ or シ and ツ. Reading, visual recognition, dictation and meaning have separate evidence. The correction for がっこ identifies the missing う. The correction for a missing っ or ッ identifies consonant timing. Preview work stays within its own course evidence.

## Recording and review status

The manifest lists 390 planned assets with stable IDs, version, transcript, reading, context, related concept, and review and licensing fields. All are pending recordings with no verified audio license or offline availability. The edition contains zero approved recordings. The 677 recording-dependent questions stay unverified in assessment. Basic preview practice can use device Japanese speech when available. Exact sound discrimination in Unit 9 requires recordings. Reviewed dialogues will require both the complete recording and its versioned lines.

Independent Japanese linguistic, pedagogical and pronunciation reviews are pending. The validator flags repeated prompts across instruction, reinforcement and assessment for review. The inventory lists those flags and every missing recording by item. Structural checks, authored-key checks and grading checks passed locally. Zero items meet the independent reviews and approval required for publication.

## Verification

| Check | Local result |
| --- | --- |
| Full course playback through the Edge course controller and PGlite migrations | All 89 nodes across 14 units. Covered the original version 1 resume, normal progression, large assessments, checkpoint resume, idempotent submissions, one-objective reassessment, cumulative coverage, and Smart Practice isolation. |
| Authored educational checks | Complete kana coverage, all canonical keys and accepted alternatives, feedback for each distractor, wrong-script evidence, missing audio, exact small-kana and long-vowel distinctions, and repeated directional confusion. |
| Phase 4–6 regressions | Education policy, legacy publishing, preview isolation, course input assistance, saved progress and adaptive behavior. |
| Frontend automated tests | Journey model, audio playback, and input and cache behavior. TypeScript compilation passed. |
| Browser walkthrough | Edge at 390 × 844 through the real course controller and a loopback PGlite database. Verified unit selection, a 99-response placement checkpoint, resumption after reload, subsequent discovery and review, directory and café labels, dialogue playback and feedback, Japanese text input, and the 11-part coverage result. Later browser scenes used seeded prerequisite history. The browser reported zero uncaught errors. |
| Android and iOS | Expo application exports completed. |

Edge reported no Japanese device voice. The browser walkthrough verified the missing-voice message first and then used a synthetic browser voice to exercise playback callbacks and transcript reveal. Live Supabase, physical Android and iOS devices, native mobile IME behavior, and recorded Japanese pronunciation quality are unverified.

## Screenshots

- [First Steps journey](./n5-section-one-qa/01-journey.png) and [unit selector](./n5-section-one-qa/02-unit-selector.png)
- [Placement question](./n5-section-one-qa/03-placement-assessment.png) and [resumed checkpoint](./n5-section-one-qa/04-resumed-checkpoint.png)
- [Hiragana discovery](./n5-section-one-qa/05-kana-discovery.png) and [katakana vocabulary](./n5-section-one-qa/06-katakana-word.png)
- [Café menu](./n5-section-one-qa/07-cafe-menu.png) and [practical Japanese typing](./n5-section-one-qa/10-practical-typing.png)
- [Dialogue playback](./n5-section-one-qa/08-dialogue.png) and [dialogue feedback](./n5-section-one-qa/09-dialogue-feedback.png)
