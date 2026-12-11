# Yamaji N5 Phase 0 and Phase 1

## Phase 0 audit

### Architecture and storage

- The Expo SDK 58.1.1 and React Native 0.88.1 app uses a React state stack in `App.tsx`, Safe Area Context and a six-tab shell. The previous Learn route rendered expanded chapter cards in the shared root scroll view. Shared styles and light/dark theme tokens live in `src/ui.tsx`. The existing Lucide and React Native SVG 15.16.0 dependencies support the journey artwork.
- Supabase Edge Functions serve the TypeScript curriculum registry. PostgreSQL stores imported vocabulary, kanji, grammar, profiles, course enrolments, versioned runs, assignment snapshots, immutable attempts, mastery evidence and review states. The Course and Timed Course migrations define persisted runs and their transactions. The Smart Learning and Existing Evidence migrations define skill evidence, review history and the connection to prior study activity.
- The Course service selects authored questions and assessment banks, uses the Smart evaluator, and derives progression from saved results. The evaluator normalizes supported Japanese readings and accepts prompt-specific variants. The Smart policy distinguishes assisted, corrective and independent evidence, and TS-FSRS schedules eligible recall. Practice keeps its separate deck generator and local journal scheduling.
- React Query caches course metadata and progress. AsyncStorage persists the journal, auth session, course outline, last loaded run and unsent course answers. Current lesson progress remains authenticated and server-owned.
- Course audio uses Expo Speech for Japanese device voices and Expo Audio for reviewed recordings or local speaking playback. The device voice affects consistency. Speaking playback is self-review.

### Inventory and root cause

| Registry edition | Teaching lessons | Checkpoints and practice assessments | Final | Roadmap activities | Release |
| --- | ---: | ---: | ---: | ---: | --- |
| v1 | 5 | 1 | 0 | 6 | Historical published edition |
| v2 | 39 | 12 | 1 | 52 | Historical published edition |
| v3 | 39 | 12 | 1 | 52 | Default published edition |
| v4 | 51 | 12 | 1 | 64 | Writing expansion preview |
| v5 | 113 | 12 | 1 | 126 | Expanded curriculum preview |

These counts come from loading the validated curriculum registry. The optional writing challenge is a separate route outside the roadmap totals. The old UI's 52 referred to 39 lessons plus 13 assessments. It used the complete roadmap as its denominator and rendered one expanded chapter by default once progress loaded. Chapter expansion exposed the rest. In v3 each chapter has at most five lessons, so the old truncation rule for lists longer than seven did not apply.

Production selects the newest published registry entry, v3. Either existing curriculum-preview environment flag selects v5. v4 remains addressable by explicit version so pinned runs can resolve. The expansion exists as authored lessons and assessment content in source. SQL imports populate the study catalog and references. They do not publish structured lessons. Requirements gate playback, while registry validation checks objectives and prerequisite ordering before serving an edition. The live project's preview flags and production run totals were outside the repository audit. [Version registry](../../supabase/functions/api/services/course/catalog.ts) · [Course service](../../supabase/functions/api/services/course/service.ts) · [Expanded inventory](n5-lesson-inventory.md)

### Published lessons by chapter

| Chapter | Lessons |
| --- | --- |
| Japanese Writing Foundations | Hiragana and sound beats, katakana in names and signs, dakuten and handakuten, small kana and doubled consonants, long vowels and a first sign |
| Introductions and Identity | Meeting someone, noun statements with です, identity questions |
| People and Relationships | Family, possession with の, company and addition with と and も |
| Numbers and Time | Numbers and counting, calendar, clock time |
| Everyday Objects and Places | Demonstratives, existence, location reading |
| Daily Routines | Polite present, object and place, routine reading, contextual verbs |
| Food and Shopping | Food orders, prices, preferences |
| Describing the World | い-adjectives, な-adjectives, comparison |
| Talking About the Past | Polite past, past descriptions, past reading |
| Connecting Actions | て-forms, requests, ongoing actions |
| Getting Around | Destinations, directions, travel planning |
| Foundations in Practice | Making plans, notices, integrated production |

### Representative teaching findings

| Area | Finding to address in a later phase |
| --- | --- |
| Writing foundations | The published first lesson introduces the full hiragana table before three practice-bank items. The learner gets little distributed work across rows. The katakana checkpoint supplies ビ in its prompt before the dedicated voicing lesson. The small-kana lesson asks for がっこう before the dedicated long-vowel lesson. Its prompt combines the current timing target with later material. |
| Vocabulary | “Meeting someone” has contextual scenes and a useful contrast, but all three supplied practice-bank prompts use choice. Distractors such as いただきます and ごちそうさま often test broad situation recognition. The learner gets no independent greeting production in this lesson. |
| Grammar | “Ask a short identity question” introduces か, negative identity, 誰 and 何 together. The bank's two character-insertion activities are split across practice and assessment. Broader question production is limited, and single-item feedback often explains only the correct form. |
| Listening and speaking | Published v3 added standalone optional listening and speaking blocks to Hiragana and sound beats. Many other example blocks contain device speech, while none of v3's published roadmap lessons is categorized as listening. v5 adds structured listening and dictation in preview. Human-voice coverage and pronunciation assessment remain limited. |
| Checkpoints | The published edition defines 78 chapter assessment prompts, 45 choice and 33 text. Chapter completion requires coverage across objectives, while some prompts use narrow fill-ins or cue the required form. The 117 lesson-bank prompts comprise 83 choice and 34 text, including conditional corrective prompts. |
| Answer quality | Text acceptance uses task-specific normalization and chosen variants. Free composition can admit multiple valid paraphrases, so typed prompts need systematic review for false negatives. Broadly phrased vocabulary or contrast items need context and distractor review. This sample did not establish a specific incorrect answer key or a measured false-negative rate. |

[Published writing content](../../supabase/functions/api/services/course/n5-writing.ts) · [Published syllabus](../../supabase/functions/api/services/course/n5-syllabus.ts) · [Smart evaluator](../../supabase/functions/api/services/smart/evaluation.ts)

### Baseline and checkpoint

The pre-edit TypeScript check and OpenJLPT reference-generation check passed. Two local Git refs capture the user’s working tree and staged tree independently, without switching branches or editing the existing index.

- Working tree `refs/checkpoints/yamaji-n5-before-phase-1` at `5d651a0`.
- Staged tree `refs/checkpoints/yamaji-n5-staged-before-phase-1` at `acfd398`.

## Phase 1 architecture and migration boundary

- `App.tsx` gives Learn a bounded scroll area inside the existing safe-area shell and preserves the tab bar and profile action.
- `src/journey/model.ts` maps legacy chapters to the six planned sections. Large chapters are split into presentation-only units. A unit keeps the original chapter gate and uses the real checkpoint at its end. Section outcomes describe the grouped material.
- `src/journey/LearnJourneyScreen.tsx`, `LearningPath.tsx` and `JourneySheet.tsx` render the header, section picker, path segments, previews and guide. Node positions derive from measured width and row layouts. Each segment mounts at most eight core nodes.
- `src/journey/courseQueries.ts` shares the existing progress and saved-run cache keys with `src/Learn.tsx`. The lesson player keeps its existing logic and entry point. Eligibility comes from server progress and the existing prerequisite chain. A chapter challenge retains its own evidence status. The ring shows measured question progress when a matching saved practice run provides a question count.
- The additive `GET /courses/:course/guide/:lesson` route exposes an existing explanation and example. The guide uses roadmap objectives if the endpoint or excerpt is unavailable. Full unit guides still need authoring.
- Development preview entries cannot start from Learn. An already-started run remains resumable through its pinned version, even if its target is absent from the displayed roadmap. The hosted preview flags were not changed.
- The migration is presentation-only. Stable level, course, chapter, lesson, activity, objective and concept IDs remain intact. There are no database migrations, new curriculum records or changes to the learning engine, mastery, FSRS rules, authentication, onboarding or study preferences. Home, Library, Practice, Stats and Settings retain their existing routes.

## Verification and acceptance

- TypeScript and the generated N5 reference consistency check passed. Expo exported Android and iOS JavaScript bundles.
- All 21 course, Smart Learning and learning-deck tests passed under a Node compatibility runner using the cached Deno dependencies. This included PostgreSQL/PGlite journeys for v3, v4 and v5, evidence separation, retry handling, evaluation and FSRS. The three client journey model tests passed with Node's test runner.
- The full application was rendered in Edge with React Native Web at 390 × 844 and 320 × 640. The fixture used the real v3 catalog and course progress projection with local test data. Browser interactions exercised the production screen, navigation and lesson player against fixture responses. Native deployment, real-account data and device audio were outside this run.
- The online Android rebuild resolved the earlier Media3 dependency blocker and then failed in Ninja because a generated native dependency path exceeded the Windows 260-character limit. No native Learn screenshot came from that build. The Windows host does not provide an iOS simulator.
- Added the five `src/journey/` modules, `tests/journey_model.test.mjs`, this report and the eight captures below. Modified `App.tsx`, `src/Learn.tsx` and the course service’s `model.ts`, `service.ts` and `course_test.ts`. The guide route is local to this change and has not been deployed to the hosted API.

| Acceptance criteria | Status |
| --- | --- |
| 1–6, path replacement, responsive geometry, semantic icons, node states and previews | Implemented and checked in the rendered browser app and the journey model tests. |
| 7–9, launch, saved-run resume, completion update and automatic continuation | Exercised through the app with fixture responses. Persisted progression and historical course runs also passed the PostgreSQL tests. |
| 10–13, section selection, progress preservation, truthful counts and bottom navigation | Section jumps, progress display and the six app tabs checked in the browser. Legacy target IDs and backend eligibility checked by tests. |
| 14–17, device layout, label spacing, system insets and scrolling | Browser render reviewed at mobile widths. Native safe-area behavior, hardware Back, device screen readers and scroll performance still require device verification. |
| 18, regressions | TypeScript, catalog consistency, course, Smart Learning, deck and journey tests passed. Native device regression coverage remains pending. |
| 19–20, original Yamaji identity and artwork | Reviewed against the supplied direction. Uses the Yamaji app mark, existing themes and original vector paths. |

## Rendered app captures

- [Learn in dark theme](n5-journey-qa/learn-dark.png) · [Learn in light theme](n5-journey-qa/learn-light.png)
- [Current lesson preview](n5-journey-qa/active-preview.png) · [Locked lesson preview](n5-journey-qa/locked-preview.png)
- [Section selector](n5-journey-qa/section-selector.png) · [Unit guide](n5-journey-qa/unit-guide.png)
- [Checkpoint-to-unit transition](n5-journey-qa/unit-transition.png) · [Small mobile viewport](n5-journey-qa/learn-small.png)
