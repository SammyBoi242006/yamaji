# Yamaji N5 adaptive learning · Phase 6

Phase 6 adds evidence-based activity selection and targeted reinforcement to the existing Learn flow. The published N5 edition has 39 lessons, 12 checkpoints, one final and 219 authored assessment questions. The opt-in First Steps course has 12 nodes and 140 authored items. The separate expanded preview remains at 688 items. No curriculum content was promoted.

## Architecture and ownership

The Phase 4 evaluator grades answers. The existing `smart_commit` transaction owns attempts, global weighted mastery and FSRS events. The course controller and `course_runs` own curriculum progress, prerequisite checks, placement and resumption. The Learn planner reads bounded evidence and ranks the eligible candidates from the pinned lesson bank. It stores the plan in the existing session settings snapshot, alongside the pinned bank, and records each assigned reason in the existing assignment row.

One migration adds the service-role `learn_evidence` read function. It returns a bounded set of the learner's relevant attempts, scoped by course environment, and keeps the original question version. It adds no tables or scheduler. Learn reads compatible production Smart Practice history when the concept ID and assessed skill agree. Published Learn and Smart Practice continue to use the same `smart_mastery` and `smart_reviews` records. Existing manual quiz cards retain their own legacy identities.

The app changed the Learn header, recommendation card, lesson feedback, summaries and the new learning-preferences sheet. The Edge Function extends the course controller, assessment feedback, course input and the shared attempt-history reader. The new adaptive modules separate pure evidence derivation, candidate ranking and scoped queries. Preview history is used locally. Preview submissions skip global mastery and scheduling, and the common Smart recent-attempt query excludes First Steps preview evidence. Older drafts and previously stored rows are not retroactively reclassified. [Pre-implementation architecture audit](n5-adaptive-phase-6-audit.md) · [Course controller](../../supabase/functions/api/services/course/service.ts) · [Evidence migration](../../supabase/migrations/20261209000007_learn_evidence.sql)

## Evidence and diagnosis

Applicable dimensions come from the eligible authored bank. A concept can have separate signals for visual recognition, Latin-letter decoding, semantic recognition or recall, Japanese production, auditory recognition, listening comprehension and dictation. A correct answer passed through a teaching hint, romaji conversion or kana keys can be supported practice. It cannot demonstrate unaided production. Viewed instruction establishes exposure. A choice can demonstrate unaided recognition without proving independent writing. A matched or ordered response remains a single scoped attempt. An unsupported input, skipped activity, interrupted connection or unverified device-audio exercise produces no incorrect observation.

The local knowledge view distinguishes not introduced, introduced, insufficient evidence, developing, demonstrated, strong and needs reinforcement. First Steps derives this view from scoped immutable attempts. For production, the existing weighted and decayed mastery rows remain authoritative. Two different successful questions can demonstrate immediate competence. The local strong classification requires three distinct successes, at least two families, at least 80% recent success and a successful retrieval in another session after 24 hours. Exact repeated answers do not increase family diversity. These are provisional rules, not calibrated measurements of proficiency.

The planner uses Phase 4 diagnostic categories and authored distractor metadata. One evidence-bearing error is possible or unresolved. Two different questions with the same target, dimension and category can establish a recurring pattern. A known alternative distinguishes directions such as え→お from お→え. Later independent successes move a pattern towards resolution, with delayed retrieval required for the resolved state. Successful English meaning answers strengthen their intended semantic skill. English copied from a Japanese-production prompt earns no new semantic credit. The diagnostic plan contains observation IDs, concept and skill metadata, and states. It adds no raw answer text to analytics. [Evidence policy](../../supabase/functions/api/services/smart/learnEvidence.ts) · [Evaluation](../../supabase/functions/api/services/smart/evaluation.ts)

## Planning, review and progression

The course engine keeps instruction and milestone order in place. It checks the course scope, versioned bank, prerequisites, publication state, media and response format before ranking. It favours current objectives, missing modalities, supported contrasts and eligible due recall, with penalties for recently seen items, repeated families and adjacent repetition. A difficulty adjustment requires at least three distinct recent responses in the relevant dimension. Difficulty and preferences do not replace a required response format.

In First Steps, the repeated-vowel path can show the existing authored comparison after feedback and offer a different valid question. The planner limits immediate additions to two per concept and one to three overall, according to pace and session length. A previously revealed question stays guided within the 24-hour window. If a suitable alternative runs out, the planner leaves the objective unresolved and shows a focus message. Focused retries preserve prior demonstrated objectives and can start without repeating the instruction screens.

Production Learn can select a due typed review for the exact shared concept and skill. It can add one or two eligible earlier reviews that support the current lesson within the existing assignment budget. Required activities keep their progression gate. The existing FSRS adapter controls due dates, ratings and the retention setting. One answer can update at most one card. Preview has no production due queue. Its delayed results are measured from prior scoped attempts. Unit milestones still require independent, objective-level coverage and the existing 80% overall rule. Missing approved audio remains unverified. [Planner](../../supabase/functions/api/services/course/adaptive.ts) · [Plan preparation](../../supabase/functions/api/services/course/adaptiveRepository.ts) · [FSRS adapter](../../supabase/functions/api/services/smart/scheduling.ts)

## Learner controls and verification

Learn offers Comfortable, Balanced and Intensive pace, and 5, 10, 15, 20 and 30 minute planning preferences. They influence the difficulty preference and optional practice budget. They do not set a timer or award early completion. Existing audio, speaking, input and reading preferences remain available. Server reasons drive the recommended next step, focused reinforcement and separate practice evidence in the lesson summary.

| Reference learner | Verified behaviour |
| --- | --- |
| A · Beginner | Instruction and prerequisites precede independent assessment. One success cannot produce strong knowledge. |
| B · Visual strength | Independent visual recognition stays separate from missing auditory evidence. |
| C · Repeated vowel confusion | Two distinct mistakes support a directional pattern, the authored contrast, and a different follow-up. A later success can resolve it. |
| D · Assistance dependence | Romaji, hints and an answer-revealed repeat do not fulfil unaided production. |
| E · Experienced | A valid placement exempts the supported recognition lessons only. Compatible prior Smart Practice evidence is reusable in production Learn. |
| F · Technical failure | Unavailable audio and unresolved grading contribute no misses. The earlier transaction and retry tests remain in the suite. |
| G · English meaning | English earns meaning evidence under the authorised policy and cannot fulfil Japanese production. |
| H · Review backlog | Exact due recall gets priority within the review cap, and core work remains eligible. Concurrent replay creates one attempt and one FSRS event. |
| I · Finite bank | Exhausting an eligible bank leaves the objective unresolved and generates no replacement question. |
| J · Interrupted milestone | The saved assignment, option order, attempts and milestone position survive resumption. |

The combined automated suite passed 48 Deno tests and 14 frontend Node tests. The client TypeScript and catalogue checks passed. Android and iOS Expo exports succeeded. The browser walkthrough completed all 12 nodes using the real course controller and local PostgreSQL-compatible storage. It saved preferences, repeated the え→お error, showed the authored contrast, retried the affected objective, and resumed an interrupted milestone. The application regression checked onboarding, all six tabs, level selection, preference persistence and the review queue. Live Supabase, physical Japanese IME and physical acoustic playback were outside this verification. [Adaptive tests](../../supabase/functions/api/services/course/adaptive_test.ts) · [First Steps integration tests](../../supabase/functions/api/services/course/first_steps_test.ts)

- [Learning preferences](n5-adaptive-qa/01-learning-preferences.png)
- [Recommended journey node](n5-adaptive-qa/02-next-recommendation.png)
- [Authored contrast after a repeated mistake](n5-adaptive-qa/03-authored-contrast.png)
- [Lesson evidence summary](n5-adaptive-qa/04-practice-evidence.png)

## Coverage and operational limits

The preview audit found 125 objective records. Forty-five have no eligible independent item while audio is pending. Sixty-seven have exactly one eligible item and 77 have exactly one eligible family. These groups overlap. Forty-six items depend on 21 pending reviewed recordings. All 140 items await independent linguistic and pedagogical approval.

The developer audit exports coverage gaps, applicable dimensions, eligible and rejected candidate counts, the deterministic reason and difficulty and a local timing sample. One run ranked a 13-item preview bank 1,000 times in about 93 ms on the development host. This figure excludes database, network and rendering time. The stored assignment reasons and lesson results can support future cohort reports. There is no live frequency dataset for recurring mistakes, timeouts or progression blockers. Separate objective families, independently reviewed audio and broader contrast variants are needed before the preview can support stronger retention claims. Uncertain open Japanese answers follow the existing evaluator policy.

```powershell
deno run --frozen --node-modules-dir=none supabase/functions/api/services/course/firstSteps/adaptiveAudit.ts
```
