# Phase 7 Smart Learning

## Repository audit and implementation plan

Yamaji runs on Expo and React Native. Its deployed API uses TypeScript in a Supabase Edge Function, while Prisma is used for catalog imports and maintenance. The catalog and authenticated profiles already live in PostgreSQL. Existing Practice Studio builds a fixed deck and the mobile journal stores older practice sessions and local FSRS cards.

1. Reuse the catalog sampler, question generator, authored content, verified Supabase identity, and the existing React Native controls. Add a separate Smart Learning route so manual practice and fixed mock tests keep their existing behavior.
2. Add typed question policies, a deterministic evaluator, observable diagnostics, skill evidence, adaptive priority rules, and server-side FSRS. Use WanaKana for controlled romaji conversion and the installed TS-FSRS major version for scheduling.
3. Add an additive migration for private preferences, sessions, assigned snapshots, immutable attempts, skill mastery, introductions, and FSRS states/events. Serialize assignment and grading with database transactions and derive the learner ID from the verified token.
4. Add Smart Learning as the default study entry point, with session resume, hints, feedback, settings, and a summary. Validate multilingual grading, distinct mastery targets, due dates, concurrent retries, authorization, and adaptive learner simulations.

Implementation entry points are `supabase/functions/api/services/smart/`, `supabase/functions/_shared/smart.ts`, `src/SmartLearning.tsx`, and the `smart_learning` migration. Existing `/practice/*` routes remain available.

## What the engine does

- **Smart Learning** is the default Home study action. The engine selects one activity at a time using due reviews, repeated mistakes, mastery evidence, the learner’s goal, and recent practice. It redistributes the session when reviews are overdue and checks the new-item limit in PostgreSQL. Allocation weights and evidence thresholds live in `policy.ts`.
- **Evaluation** uses the question’s acceptance policy. Flexible cloze accepts contextual English and Japanese variants, as well as kana or romaji for forms that permit them. A contextual English answer earns the full score for the question and records contextual evidence. Japanese form, spelling, and reading remain separate skills. Unknown free-text answers and ambiguity reports are left ungraded.
- **Diagnostics** report observable cues such as missing small っ, dakuten differences, long-vowel differences, a particle contrast, or tense and negation changes. The engine can insert a validated corrective activity after an answer. Corrective practice does not update independent mastery or FSRS. Review recommendations distinguish repeated observations from a single attempt.
- **Mastery** uses weighted positive and negative evidence by concept and skill. It tracks independent and assisted success and applies a 90-day evidence half-life. Mastered status requires independent recalls in multiple contexts plus a delayed review. An overdue card can retain its mastered state.
- **FSRS** automatically rates eligible recall and schedules the next review. New cards use a 90% retention target. A learner can override the proposed difficulty within bounds set by the evidence. A skipped, ungraded, or immediate corrective response cannot reschedule a recall card. Review events retain the previous and new state and the automatic and final ratings.
- **Assessments** include a placement check, a subject assessment, and a mastery checkpoint. The existing three-section timed practice mock remains available through Practice Studio. Its scores are raw Yamaji practice scores.

## Files and dependencies

| Location | Responsibility |
| --- | --- |
| `supabase/functions/_shared/smart.ts` | Typed public preferences, activities, results, and mastery views |
| `supabase/functions/api/services/smart/questions.ts` | Catalog and authored question templates, answer policies, prerequisite links, and contrast exercises |
| `evaluation.ts`, `policy.ts`, `scheduling.ts` in the Smart Learning service | Evaluation and diagnostics, priority and mastery rules, and the authoritative FSRS wrapper |
| `repository.ts` and `session.ts` in the Smart Learning service | Private database queries, preferences validation, route handling, assignment, attempt submission, and summaries |
| `20261209000003_smart_learning.sql` | Adds private tables, ownership constraints, indexes, idempotent assignment and attempt transactions, and an immutable review-event stream for the application |
| `src/SmartLearning.tsx`, `App.tsx`, `src/Home.tsx` | Smart Learning dashboard, session interface, accessibility controls, assessments, and navigation |
| `smart_test.ts` and `tests/sql/smart_learning.sql` | Evaluator, learner simulation, and transactional database checks |

The Edge Function pins WanaKana 5.3.1 for romaji and kana conversion and TS-FSRS 5.4.2 for FSRS-6. Shared request types compile with Expo. Smart Learning adds no native mobile dependency. [WanaKana options](https://wanakana.com/docs/global.html) · [TS-FSRS version guide](https://open-spaced-repetition.github.io/ts-fsrs/guide/migration)

## API and permissions

All `/api/v1/learning` routes require a verified Supabase user token. The Edge Function derives the learner ID from the token. Direct mobile roles have no access to private attempt, question, mastery, or review data. A session can be retrieved only by its owner. The server strips answer policies and unrevealed hints from question payloads. Database functions lock the learner and session during grading, store one result per activity and idempotency key, and validate the expected hint and FSRS versions before updating dependent records.

| Method and path relative to `/api/v1/learning` | Purpose |
| --- | --- |
| `GET /` or `GET /recommendations` | Dashboard, learning preferences, due count, and the open session |
| `PATCH /preferences` | Update target level, daily/session minutes, new-item limit, subjects, input and answer preferences, hints, reading support, accessibility, and review priority |
| `POST /sessions` or `POST /assessments` | Create or resume a session with mode `smart`, `diagnostic`, `topic`, or `checkpoint` |
| `GET /sessions/:id` | Retrieve the last activity and hint or feedback state |
| `POST /sessions/:id/next` | Assign the next eligible activity or return the pending activity |
| `POST /sessions/:id/answer`, `/hint`, `/skip`, `/reveal`, or `/report` | Grade an answer, reveal a hint, record a skip, teach the answer, or flag an ambiguous question |
| `POST /sessions/:id/complete` | Close a session and return its summary |
| `GET /mastery`, `/weaknesses`, `/reviews`, or `/history?offset=0` | Inspect learner-owned skill evidence, diagnostics, schedules, or paginated sessions |

## Try it in the app

1. Open Home and tap **Start learning**. In **Learning preferences**, choose N5, include Grammar, and save. Start a session or a Grammar topic assessment.
2. For **毎朝パンを＿＿＿。**, enter *eat* or *tabemasu*. Both receive full question credit. The English response records contextual understanding. For **学校＿＿＿行きます。**, both に and へ are accepted.
3. For the reading of **学校**, try がこう. The feedback identifies the missing small っ. Continue to the contrast activity and check the session summary afterward.
4. Pause after revealing a hint or checking an answer, then reopen Smart Learning. The server restores the pending activity or feedback. Open a fresh session once the previous one is complete to apply new settings.
5. Run a fixed mock from Practice Studio to check timed test behavior separately.

## Verification and boundaries

- `deno test --node-modules-dir=none supabase/functions/api/services/smart/smart_test.ts supabase/functions/api/services/learningDeck_test.ts` checks multilingual policies, near misses, ambiguity, distinct evidence, automatic ratings, simulations, and public payload shape. Run `tests/sql/smart_learning.sql` on a local migrated database to check privileges, ownership, retry behavior, cap enforcement, and completion. The SQL test rolls back its fixture data.
- The hosted API was exercised with two temporary confirmed test identities. It accepted authenticated session creation and resume, rejected cross-account reads and writes, and produced one result for concurrent answer retries. The fixture accounts were removed after verification.
- Curated free-text contexts are concentrated at N5 and N4. Catalog templates and existing practice mocks cover the other levels. Open-ended responses outside the verified variants can remain ungraded. The project has no external semantic evaluator or model training.
- Listening, handwriting, and pronunciation assessment remain unavailable. The prerequisite and contrast banks are intentionally small. This release does not include a full linguistic validator for unrestricted Japanese production, a content editor for learner reports, automatic archival or retention jobs, or migration of the older local Practice Studio journal into Smart Learning mastery. Smart Learning persists the assigned activity and hints across interruptions. Unsubmitted draft text is kept only while the screen is open.
