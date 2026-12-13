# N5 Learn architecture audit · Phase 6

## Ownership before implementation

| Responsibility | Existing owner | Phase 6 extension |
| --- | --- | --- |
| Answer evaluation | Smart `evaluate`, with Phase 4 assessment contracts | Classify signals from the graded result and preserve scoped mistake provenance. |
| Attempts and production mastery | Supabase `smart_commit` and `smart_mastery`, keyed by learner, concept and skill | Keep the same transaction and use the stored attempts for evidence sufficiency. |
| Structured review | `smart_reviews`, `smart_review_events` and the existing FSRS adapter | Select compatible due objectives in Learn. Keep the existing rating and retention policy. |
| Curriculum and placement | `course_runs`, `courseProgress`, the Phase 4 publication gate and First Steps milestone policy | Keep prerequisite checks, placement evidence, pinned banks and course versions. |
| Session planning | The Smart selector for Smart Practice and the course controller for Learn | Use a bounded, deterministic course plan tied to the pinned node. |
| Resume and offline | Edge Function ownership checks, transactional RPCs and the client's cached snapshot, drafts and queued answers | Preserve assignment IDs, versioning and idempotent replay. |

Production mastery already decays weighted evidence over time, tracks independent and assisted successes and records successful due reviews. Its context count uses assignment templates as a diversity proxy. The basic course selector looks for a repair after a miss. First Steps already focuses a retry on unresolved objectives and preserves prior demonstrations. Neither course selector uses a cross-session, directional mistake pattern, family diversity, skill-specific difficulty or a compatible review backlog to choose its next activity.

The Phase 4 evaluator separates meaning, writing, pronunciation-related skills and assistance. Phase 5 device-only listening and preview answers do not write global mastery or FSRS events. The shared Smart history query still reads all recent attempt rows, so preview rows can influence production recommendations even with those writes suppressed. First Steps has a separate course key and an Edge Function flag, and the preview is absent from the normal catalogue. Scope both read and write paths explicitly.

Smart Practice and production Learn use the shared mastery and review rows when their concept ID and skill agree. Library lookups and the legacy quiz review cards have their own display and practice data. The legacy cards have no reliable stable mapping to every structured assessment dimension. Their existing schedules should remain separate from this integration.

Published N5 has 39 lessons, 12 checkpoints and one final. First Steps has 12 opt-in nodes, 140 authored items and 46 audio-dependent items awaiting 21 reviewed recordings. All 140 await independent linguistic and pedagogical approval. The implementation should use the existing bank and surface gaps where distinct items are unavailable.

The repository already includes Deno evaluator and PostgreSQL-compatible integration tests, Node journey and audio tests, and the Phase 5 local browser and Expo verification. New coverage should exercise adaptive decisions and production/preview separation against these same entry points. [Course controller](../../supabase/functions/api/services/course/service.ts) · [Smart policy](../../supabase/functions/api/services/smart/policy.ts) · [FSRS adapter](../../supabase/functions/api/services/smart/scheduling.ts) · [Transactional schema](../../supabase/migrations/20261209000003_smart_learning.sql) · [Phase 5 report](n5-first-steps-phase-5.md)
