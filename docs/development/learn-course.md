# Yamaji Learn

See [N5 curriculum V2](n5-curriculum-v2.md) for the 126-entry preview, adaptive audio practice, and validation status. The 39-lesson inventory below describes the first published edition.

## Audit and implementation checkpoint

`refs/yamaji/checkpoints/pre-learn-course` records the working tree before Learn, including the uncommitted application work. It was created with a temporary Git index. The active branch, staging area, and existing files were left in place.

The React Native app uses Expo SDK 58 and a state-based route stack in `App.tsx`. Supabase Auth already provides the learner identity and default JLPT level. The public catalog holds Japanese entries, while the Edge Function owns Smart Learning evaluation, attempts, mastery, and FSRS. Practice Studio and the older local journal remain separate from the course roadmap. AsyncStorage and TanStack Query are already available for cached authoring content and recovery.

1. Add a versioned curriculum registry with stable course, chapter, lesson, and objective keys, structured blocks, validated catalog references, and an acyclic prerequisite graph. N5 ships first. Other levels appear only in the availability selector.
2. Persist course enrolment and session checkpoints in an additive migration. Attach each attempt run to a private, scoped Smart Learning session. Reuse its evaluator, atomic attempt transaction, mastery, and FSRS, and keep the course completion rules separate from that evidence.
3. Add Learn and its focused route flow using the existing navigation, theme, accessibility primitives, and Japanese playback. Keep assessment answer keys private and withhold feedback until submission. Cache read-only course material and recover queued requests by identity and idempotency key.
4. Validate the writing foundations chapter before expanding the authoring bank. Exercise the existing learning and manually timed mock tests as regressions. Validate the expanded roadmap, chapter assessment coverage, final assessment, persistence, and profile-level independence.

The main integration risks are selecting the wrong learner scope, counting one answer twice, treating assisted course completion as durable mastery, and exposing the wrong lesson version after an interrupted session. Content is original or attributed to the licensed Japanese catalog. N5 alignment uses the Japan Foundation proficiency descriptions as a reference. [JLPT proficiency descriptions](https://www.fi.emb-japan.go.jp/files/100880956.pdf#page=14) · [Catalog licenses](../../LICENSES/)

## N5 Japanese Foundations

| Chapter | Lessons | Practical outcome |
| --- | ---: | --- |
| Japanese Writing Foundations | 5 | Read hiragana and katakana, including voicing, small kana and long vowels. An optional challenge can exempt experienced learners. |
| Introductions and Identity | 3 | Greet someone, introduce yourself and ask a short identity question. |
| People and Relationships | 3 | Introduce family, show possession, and express company or addition. |
| Numbers and Time | 3 | Count objects, read dates, and agree on a time. |
| Everyday Objects and Places | 3 | Identify objects and understand where people or things are. |
| Daily Routines | 4 | Describe habits and complete a sentence with an appropriate action, using verified Japanese or English equivalents where allowed. |
| Food and Shopping | 3 | Order food, understand prices, and express preferences. |
| Describing the World | 3 | Describe and compare objects and places. |
| Talking About the Past | 3 | Describe past actions and states and distinguish an event from a non-event. |
| Connecting Actions | 3 | Build the て-form, make requests, ask permission, and read a short sequence. |
| Getting Around | 3 | Understand destinations, transport and directions. |
| Foundations in Practice | 3 | Make plans, read notices and write short messages. Includes an ungraded listening activity. |

Each lesson has a required outcome, original teaching blocks, contextual examples, a recall and application check, and a different corrective exercise if an answer is missed. Each chapter has an assessment with two prompts per objective. The 24-question final uses two new prompts per chapter, with an 80% score threshold and at least one demonstrated objective in every tested chapter. The writing challenge applies the checkpoint standard and marks lessons as exempted, rather than simulating completed instruction. Course completion and Smart Learning mastery are recorded separately.

The course reference manifest maps the complete pinned N5 dataset to lessons. It validates 674 vocabulary entries, 84 kanji and 81 grammar points. Authored references and topic mappings lead into supplemental words, kanji and patterns. Supplementary reference entries do not represent individually assessed objectives. Run `python scripts/build_n5_course_catalog.py --check` after edits. [Content manifest generator](../../scripts/build_n5_course_catalog.py) · [Japanese writing](../../supabase/functions/api/services/course/n5-writing.ts) · [N5 syllabus](../../supabase/functions/api/services/course/n5-syllabus.ts)

## Architecture and endpoints

The [`courses` migration](../../supabase/migrations/20261209000004_courses.sql) adds enrolment and versioned runs. Every run holds its teaching checkpoint and a scoped Smart Learning session. The existing Smart attempt transaction still evaluates and stores answers, awards evidence, and schedules eligible recall. A selection response grants recognition evidence when the objective involves independently producing a form. Immediate corrective practice can support lesson completion while remaining ineligible for independent mastery and FSRS.

| API under `/api/v1/courses` | Access and purpose |
| --- | --- |
| `GET /` | Public level availability. Only N5 is published. |
| `GET /:course` | Public versioned roadmap. |
| `GET /:course/references/:lesson` | Public linked N5 catalog entries for a lesson. |
| `GET /:course/progress` | Signed-in learner’s enrolment, recommendation, completion and due count. |
| `POST /:course/runs` | Starts an eligible activity or resumes the open run. |
| `GET /:course/runs/:id` | Resumes the learner’s teaching, practice or results state. |
| `POST /:course/runs/:id/next`, `/hint`, `/answer`, `/skip` | Idempotent advancement and existing evidence processing. The course API withholds assessment answers until the run is complete. |

Course content and the last activity can be read from device cache after a successful visit. A response queued on device uploads when the learner reconnects and retries or reopens the run. The server still grades and schedules every attempt, so offline access does not provide local grading or download a full course with answer keys. Settings and the learner’s JLPT target stay independent of the course selector. `EXPO_PUBLIC_LEARN_ENABLED=false` hides the client tab if needed. Learn adds no runtime mobile dependency.

Optional listening and speaking blocks offer **Skip listening** or **Skip speaking**. Skipping saves the next lesson position and stops any playback. It has no effect on scoring or mastery. Listening can also be done with the transcript and speaking practice is self-guided. Course version 3 adds both options to the first hiragana lesson for new runs. Existing runs keep the lesson content version they started with.

## Verification and release boundaries

- The first writing chapter passed a database and mobile-component walkthrough before the rest of the content was added. The full database test goes through all 39 lessons, 12 chapter checkpoints and the final. It checks remediation, retry safety, course privacy, progression and shared review records.
- Run `npx tsc --noEmit`, `python scripts/build_n5_course_catalog.py --check`, and `deno test --node-modules-dir=none --allow-read supabase/functions/api/services/course supabase/functions/api/services/smart/smart_test.ts supabase/functions/api/services/learningDeck_test.ts`. The test suite uses PGlite only in the database journey test. Export Expo’s Android and iOS bundles after changing the client.
- From **Learn**, select N4 and open the suggested N5 course. Confirm the study profile still shows N4. Start Hiragana, advance a block, leave, and resume. Miss the first primary exercise to check corrective practice. Use the writing challenge to check assessment gating and the absence of answer feedback until submission. The final remains unavailable until the twelve checkpoints pass.
- The final covers written vocabulary, kanji, grammar and reading. Voice playback and a transcript-based listening activity support practice. A scored listening section requires verified audio, licensing and validation across supported devices. The course does not claim official JLPT scoring, certify speaking or handwriting, or offer scored courses for N4–N1. The educator content was authored and checked against the course objectives and catalog during implementation, without an independent human Japanese-language review.
