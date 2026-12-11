# Yamaji N5 Phase 2 lesson player

## Integration audit

The Phase 1 Learn map opens the existing `CourseRun` stack route. Its player is Learn-specific. Practice and Smart Learning use their own screens and the shared question types, evaluator, audio utilities and persistence services. Phase 2 replaces the CourseRun presentation inside the existing safe-area frame. The other routes retain their existing components.

Course runs pin curriculum versions and persist teaching position through `course_advance_block`. The existing Smart session supplies assigned questions, user-scoped attempts, hints, evaluator diagnostics, mastery evidence and FSRS updates. Formal assessments redact immediate grading on the server. Course completion updates the React Query progress observed by the journey. AsyncStorage retains the existing run and pending-response keys.

The old player put instruction, input and feedback in one panel inside the app's shared scroll container. Multiple-choice and ordering used the Smart Learning input, progress included the whole potential question bank, and there was no persistent activity header or bottom action. Phase 2 isolates visual components, keeps assessment-sensitive data out of the presentation contract and preserves the pinned runs.

## Architecture and scope

- `src/Learn.tsx` mounts the focused player on the existing CourseRun route. The header and action bar sit outside the activity scroll view. Android uses the existing resize mode and the iOS frame uses keyboard avoidance. The player owns Android hardware Back while it is open.
- `src/lesson/useCourseRun.ts` owns session transitions, error recovery, the in-flight lock, server cache updates and learner-scoped drafts. It retains the existing pending-attempt keys and assignment IDs. Recovery checks the server for a receipt before replaying a pending attempt. Validation errors allow editing the draft.
- `LessonUI.tsx`, `TeachingActivity.tsx`, `QuestionActivity.tsx`, `AnswerArea.tsx` and `LessonFeedback.tsx` supply reusable activity renderers, Japanese text, choices, input, progress, feedback and summary. The teaching and answer registries share a typed contract with the pinned curriculum.
- `supabase/functions/api/services/course/presentation.ts` adapts the existing published kana charts, object-particle example and polite-form lesson in place. Their block indices, question IDs and assessment requirements remain stable. Separate core-practice progress omits extra audio and remediation from the denominator. Formal assessments retain deferred feedback, and the course service omits instructional reading support and answer hints except the existing optional-media accommodation.
- Reused the Phase 1 sheet, theme context, Expo audio and speech services, licensed stroke paths, TanStack Query, AsyncStorage, existing lesson evaluation, evidence and FSRS. No migration, new production activities, dependency upgrades or hosted deployment.

## Support and limitations

| Area | Phase 2 presentation and scope |
| --- | --- |
| Discovery | Kana, vocabulary, kanji, grammar patterns, interactive grammar breakdown, examples, stroke order where data exists, conjugation, tables, reading and dialogues. Vocabulary and kanji discovery use structured authored blocks. |
| Answer layouts | Vertical choices, kana grids, inline blanks, native typed recall, multiline production, ordered tiles, matching and targeted correction. Matching uses the existing ordered-ID contract, with one result for the group. Ordered tiles have unique IDs, and learners can remove and reinsert them. The existing course authoring helper still expects distinct tile text. |
| Reading aids | Authored readings can appear above segments in teaching screens. Legacy whole-line readings remain readable as a separate line. Formal questions suppress support that could disclose answers. Inline blanks can display multiple empty spans. Existing typed policies consume one response string. |
| Help | Revealed hints are presented in order after the existing server records assistance. The current contract permits up to three authored hints. Word banks, additional hint tiers and reveal-and-relearn require authored payloads and evidence-policy work. |
| Answers and feedback | Supports evaluator-confirmed alternatives, English meaning, partial credit, corrective feedback, uncertainty, unavailable evaluation and deferred assessment results. Some legacy text policies only accept enumerated forms and provide generic or narrow feedback. The UI displays the evaluator's explanation and diagnoses when supplied. |
| Listening and conversation | Listening, dictation and guided dialogue use current device speech or reviewed assets when supplied. Missing audio is visible and existing transcript assistance stays opt-in. Optional pronunciation and recording are self-guided. Device voice availability and review quality vary. |
| Lesson summary | Shows actual response accuracy and named objective evidence when returned by the service. Displays weaknesses and the next due review when available. Active learning time and long-term retention metrics are absent from the course-run contract. |

Phase 3 remains the audio, playback reliability, native input and speech-infrastructure work. Phase 4 remains comprehensive question authoring, analysis of alternative answers and distractors, new assistance tiers, independent matching evidence and deeper linguistic diagnostic validation.

## Reference sequences

The three fixtures live in `supabase/functions/api/services/course/fixtures/lesson-player.ts`. They are excluded from course availability and the production roadmap.

| Sequence | Contents |
| --- | --- |
| First Japanese sounds | The existing five-vowel and K-row preview lesson, annotated あ, scaffolded あい, kana recognition, typed recall, word application, optional sound recognition and separate exit prompts. |
| Using the particle を | Vocabulary and kanji preparation, polite forms, annotated を and に, object recognition, typed particle completion, progressive hints, sentence assembly, independent production, correction and matching. |
| Understanding everyday Japanese | A café dialogue, contextual comprehension, English or Japanese semantic response, optional listening and dictation, guided reply and exit prompts. |

## Files

- Added `src/lesson/AnswerArea.tsx`, `LessonFeedback.tsx`, `LessonUI.tsx`, `QuestionActivity.tsx`, `TeachingActivity.tsx` and `useCourseRun.ts`.
- Added the course presentation adapter, isolated lesson fixtures and `lesson_player_test.ts`.
- Updated `App.tsx`, `src/Learn.tsx`, `src/CourseAudio.tsx`, `src/api.ts`, the shared course types and the existing course model and service.

## Verification and acceptance

- TypeScript, the N5 reference-generation check, 24 course/Smart Learning/deck tests and three Phase 1 journey tests passed. The regression run used Node with cached Deno dependencies and exercised PostgreSQL/PGlite course journeys for editions 3, 4 and 5. The three Phase 2 backend tests covered the published inventory and block position, adaptive progress, correct and incorrect grading, accepted alternatives and assistance.
- The actual React Native application rendered in Edge using React Native Web and local fixtures. The fixture used the existing evaluator and summary logic. Browser flows covered the Learn launch, teaching, choice, kana and Japanese text, ordering, matching, two progressive hints, correct and corrective results, a rapid double press, draft recovery after reload, a recoverable HTTP 503, completion and the journey-node update. The separate browser regression verified onboarding settings, all six routes and theme persistence after reload.
- The listening screen was exercised through its play control, transcript assistance and an unavailable media fixture. Audible Japanese playback was not independently confirmed. The dictation view and skip flow were inspected. Device microphone and speech quality checks remain part of Phase 3.
- Expo Android and iOS bundles exported. The Android x86_64 debug APK built with a temporary CMake object-path limit. The automatic execution policy rejected the command to start Metro with the local test fixture configuration. Native lesson interaction, IME composition, safe-area behavior and device screen readers remain unverified. The keyboard image is a browser viewport resize simulation. An iOS simulator was unavailable on this Windows host.

| Acceptance area | Status |
| --- | --- |
| Immersive screen, Japanese typography, teaching content and activity-specific layouts | Implemented and visually inspected in Edge. |
| Choice, typed recall, ordering, matching, hints and evidence-aware feedback | Verified by the reference flows and existing evaluator tests. |
| Resumption, safe retry, duplicate suppression and completion updates | Verified in the local browser flows. Existing transactional persistence passed the PostgreSQL tests. |
| Formal assessment behavior and legacy course compatibility | Server regression coverage passed. Device interaction and audio remain unverified. |
| Phase 1 journey, preferences, onboarding and other tabs | Browser regression passed. |
| Small-screen and keyboard layout | Reviewed at 390 × 844 and 320 × 640, plus a 320 × 430 browser resize with input focus. Native device acceptance is pending. |

## Rendered captures

| Area | Screens |
| --- | --- |
| Discovery | [Kana](n5-lesson-qa/01-kana-discovery.png), [vocabulary](n5-lesson-qa/03-vocabulary.png), [kanji](n5-lesson-qa/04-kanji.png), [conjugation](n5-lesson-qa/05-conjugation.png), [grammar](n5-lesson-qa/06-grammar.png) |
| Answer layouts | [Kana recognition](n5-lesson-qa/02-kana-recognition.png), [multiple choice](n5-lesson-qa/07-multiple-choice.png), [inline blank](n5-lesson-qa/09-fill-blank.png), [sentence construction](n5-lesson-qa/12-sentence-construction.png), [typing](n5-lesson-qa/13-japanese-typing.png), [matching](n5-lesson-qa/15-matching.png) |
| Reading and media | [Reading](n5-lesson-qa/17-reading.png), [listening](n5-lesson-qa/19-listening.png), [dictation](n5-lesson-qa/20-dictation.png), [guided conversation](n5-lesson-qa/21-guided-conversation.png) |
| Feedback and result | [Correct](n5-lesson-qa/08-correct-feedback.png), [hints](n5-lesson-qa/10-progressive-hints.png), [incorrect](n5-lesson-qa/11-incorrect-feedback.png), [Japanese alternative](n5-lesson-qa/14-accepted-alternative.png), [English meaning](n5-lesson-qa/18-semantic-feedback.png), [summary](n5-lesson-qa/16-lesson-summary.png) |
| Responsive layouts | [320-pixel viewport](n5-lesson-qa/22-small-audio-unavailable.png), [keyboard resize simulation](n5-lesson-qa/23-keyboard-resize-simulation.png) |
