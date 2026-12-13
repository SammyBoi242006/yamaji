# Yamaji N5 First Steps · Phase 5

The first two units are playable in a development preview through the existing Learn journey and lesson player. The published edition remains at 39 lessons, 12 checkpoints and one final. The preview adds 12 nodes to its own course, with no new production nodes. Set `YAMAJI_N5_FIRST_STEPS_PREVIEW=true` in the development Edge Function environment to expose the preview in Learn.

## Unit and activity inventory

The question tables contain 140 distinct IDs. The prose states 128. This implementation preserves every table row, including 63 items in Unit 1 and 77 in Unit 2. The two quick-retrieval appearances in Node 2 reuse Node 1 content and are outside the 140-item count. Ordinary runs select coverage items and hold authored alternatives for reinforcement.

| Unit | Node | Teaching and guided activities | Authored items | Audio-dependent |
| --- | --- | --- | ---: | ---: |
| 1 | Your first three sounds | Welcome, three individual kana cards, three-sound comparison | 9 | 3 |
| 1 | Complete the vowel family | Two retrieval questions before the two new cards and five-vowel comparison | 8 | 2 |
| 1 | Recognise and remember | Recall introduction and Japanese input guide | 9 | 0 |
| 1 | Read your first words | Sound combination with whole-word playback and five vocabulary cards | 10 | 0 |
| 1 | Listen, type and repeat | Listening introduction and three optional speaking cards after the score summary | 10 | 10 |
| 1 | First milestone | Five-vowel recognition, decoding, meaning and independent typing | 17 | 6 |
| 2 | Meet the K sounds | K-family introduction and three individual kana cards | 8 | 2 |
| 2 | Complete the K family | Two kana cards and a paired vowel/K comparison | 8 | 2 |
| 2 | Sounds that belong together | Five paired contrasts before independent recall and decoding | 10 | 0 |
| 2 | Your Japanese vocabulary grows | Six vocabulary cards, a reading introduction and an interactive text scene | 12 | 0 |
| 2 | Understand what you hear | Listening introduction and three optional speaking cards after the score summary | 13 | 13 |
| 2 | The first ten characters | Cumulative recognition, decoding, meaning and independent typing | 26 | 8 |

The 40 instructional blocks include ten individual character cards, eleven word cards and six optional speaking cards. The word scene uses accessible descriptions for a house, a pond and a train station. Recognition practice in the scene does not affect the score. [Unit 1 source](../../supabase/functions/api/services/course/firstSteps/unit1.ts) · [Unit 2 source](../../supabase/functions/api/services/course/firstSteps/unit2.ts)

## Kana and vocabulary coverage

Unit 1 introduces あ, い and う first, then え and お. Unit 2 introduces か, き and く first, then け and こ. Each scored item records the concepts and introduced characters it uses, including distractors and matching tiles. The Latin reading policy tests sound decoding separately from word meaning and from hiragana production.

| Unit | Vocabulary taught |
| --- | --- |
| 1 | あい (love), いえ (house or home), うえ (above or on top), え (picture or drawing), あお (blue as a noun) |
| 2 | かお (face), こえ (voice), いけ (pond), えき (train station), あき (autumn or fall), ここ (here) |

Nine words reuse pinned catalogue concepts. The pinned vocabulary dataset has no matching entry for あい or かお, so they have local teaching concept IDs. They do not add duplicate library records. Learners see the hiragana forms. The catalogue keys for words such as 家 and 駅 remain internal. Native kana entry can demonstrate independent production. In-app kana keys, romaji conversion and revealed hints carry their assistance metadata. Matching retains per-pair outcomes and does not create multiple independent attempts. [Vocabulary and kana data](../../supabase/functions/api/services/course/firstSteps/content.ts)

## Audio, validation and review

There are 21 versioned audio manifest entries, covering ten isolated kana and eleven words. Isolated え and the word え have different reference IDs. The manifest records intended text, reading, concept, context, source, provider, version, availability, review and licensing. All 21 reviewed recordings are pending. Device speech is available for preview instruction and optional practice where the device offers a Japanese voice. It produces no independent auditory or dictation evidence. Playback failure can be skipped without an incorrect attempt. The optional recorder uses the existing local playback and recording flow and produces no pronunciation score. [Audio manifest and vocabulary data](../../supabase/functions/api/services/course/firstSteps/content.ts)

The Phase 4 validator found no other structural blockers. Ninety-four items pass structural checks. Forty-six require a reviewed recording, and 31 repeated prompts are flagged for review, including the deliberate reuse of authored forms in practice and milestone contexts. All 140 items await independent linguistic and pedagogical approval. No new item is eligible for production. Eleven Unit 1 and eighteen Unit 2 milestone items can be scored in the preview. The other six and eight items remain pending with explicit unverified outcomes. [Validation entry point](../../supabase/functions/api/services/course/firstSteps/audit.ts)

## Milestones and migration

A milestone requires at least 80% on scored items plus its per-character recognition and required skill coverage. Strong vocabulary performance cannot cover a missing kana objective. Unit 2 includes retention questions for earlier vowels. Unit 1 establishes visual recognition of お while the Unit 2 listening item remains pending. Ordinary lesson retries reopen the missing objectives without repeating teaching screens. Feedback uses authored contrasts and character-position comparisons. Device speech and assisted production are excluded from independent accuracy.

The existing `hiragana` lesson in published edition 3 and `hira-a-k` in preview edition 5 overlap the new units. Both remain addressable under their original editions. They use broad concepts (`course:kana:hiragana` and `course:kana:hira-a-k`) that do not prove each character or input skill. First Steps adds granular kana IDs, reuses canonical word keys where available, and preserves the two existing editions and their attempts. The opt-in course uses a separate course key to keep active runs and progress distinct. No database migration or mastery reset is needed.

An existing learner can start the unit milestone as a placement check. Passing it can cover the recognition lessons only where every introduced kana was directly demonstrated. Recall, vocabulary and audio nodes still require their own work. Existing completion flags alone do not grant preview credit. A passing preview milestone preserves its written and visual results while reporting audio as unverified. Preview attempts use the existing attempt history and do not update global mastery or FSRS. [Progression and placement](../../supabase/functions/api/services/course/firstSteps/progress.ts) · [Course controller](../../supabase/functions/api/services/course/service.ts) · [Published and preview registry](../../supabase/functions/api/services/course/catalog.ts)

## Verification

| Acceptance area | Verification |
| --- | --- |
| Absolute beginner and learning sequence | The course controller completed all 12 nodes over a PostgreSQL-compatible local database. Node 2 presented both retrieval questions before any new kana. The interaction tests verified vocabulary prerequisites, the intro and comparisons, and the accessible text scene. |
| Known-character placement and migration | Milestone coverage exempted the eligible recognition lessons only. The integration retained a pre-existing edition 3 run and its original question version. |
| Vowel and K-family confusion | Checked the specific contrast feedback and selection of an authored alternative on a missed objective. The focused retry did not replay teaching screens. |
| Vocabulary and English answer policy | Checked “home”, “fall” and “train station”. An English gloss demonstrates meaning in the appropriate item and does not demonstrate Japanese transcription. |
| Audio failure and input | Checked the unavailable response, optional-device practice and skip, and distinct native, romaji and kana-key evidence. Native input was exercised by submitting Japanese text through the standard field. A physical-device IME and acoustic output were outside these tests. |
| Interrupted milestones | Checked stable option IDs and saved placement, concealed keys before completion and idempotent answer replay. |
| Publication and existing app | Checked opt-in isolation, no fabricated review, unchanged published counts, prior edition progression, client navigation and reviews. |

The automated runs passed 42 Deno tests and 13 frontend Node tests, the client TypeScript and catalogue checks, and Android and iOS Expo exports. Every authored key and distractor was checked through the existing evaluator. Browser verification used a local database and the real course controller with fixture authentication. It exercised all 12 nodes, milestone resume, the six application tabs, onboarding, theme persistence, level selection and the existing review queue. No live Supabase or physical-device checks were performed. [Backend acceptance tests](../../supabase/functions/api/services/course/first_steps_test.ts) · [Journey tests](../../tests/journey_model.test.mjs)

### Screenshots

- [Journey](n5-first-steps-qa/00-journey.png)
- [Kana discovery](n5-first-steps-qa/01-kana-discovery.png)
- [Listening preview](n5-first-steps-qa/02-listening.png)
- [Kana typing](n5-first-steps-qa/03-kana-typing.png)
- [Specific corrective feedback](n5-first-steps-qa/03b-specific-feedback.png)
- [Milestone question](n5-first-steps-qa/04-milestone-question.png)
- [Milestone summary with listening unverified](n5-first-steps-qa/05-milestone-summary.png)
- [Contextual vocabulary scene](n5-first-steps-qa/06-contextual-vocabulary.png)

The audit command exports the node inventory, review findings and versioned audio manifest as JSON.

```powershell
deno run --frozen --node-modules-dir=none supabase/functions/api/services/course/firstSteps/audit.ts
```
