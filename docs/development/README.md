# Yamaji development guide

Yamaji is a Japanese study app for Android and iOS. Its five tabs cover the study room, library, Practice Studio, statistics, and settings. The project combines public study material with a signed-in profile and a journal stored on the device.

| Guide | Covers |
| --- | --- |
| [Architecture and technology](architecture.md) | The mobile app, native integrations, API, authentication, database, data pipeline, and storage |
| [Feature walkthroughs](features.md) | What each screen does and how the library and quiz work from tap to database |
| [Running and maintaining Yamaji](maintenance.md) | Local setup, testing, deployment, data updates, and troubleshooting |
| [Smart Learning](smart-learning.md) | Personalized sessions, answer policies, mastery, server-side FSRS, and verification |
| [Learn and the N5 curriculum](learn-course.md) | Course sequencing, authored lessons, assessment gates, recovery, and catalogue mapping |

## Development journey

1. **Build the study experience.** The original mobile screens used small bundled samples to establish the study room, study cards, practice, local progress, and exercises. Shared components and themes gave those screens a common visual structure. [Sample data and study types](../../src/study.ts) · [Shared UI](../../src/ui.tsx)
2. **Import the N5 collection.** Python normalized OpenJLPT source files into linked kanji, vocabulary, grammar, and sentence records. The first seed contained 84 kanji, 674 vocabulary entries, and 81 grammar patterns. Supabase PostgreSQL made the collection available through a versioned API. [N5 pipeline](../database.md) · [Initial schema](../../supabase/migrations/20261207000000_n5_content_schema.sql)
3. **Add accounts and onboarding.** Supabase Auth added email and provider sign-in. The onboarding form writes the learner’s display name, target JLPT level, daily goal, and preferred subjects to a profile that only its owner can access. [Onboarding migration](../../supabase/migrations/20261207213000_profile_onboarding.sql) · [Account screen](../../src/auth/AccountScreen.tsx)
4. **Expand the library to N5 through N1.** The content pipeline added all five OpenJLPT levels, supplemented the kanji from the supplied lists and KANJIDIC2, and extracted ordered KanjiVG strokes. The library grew to 2,680 kanji, 7,811 vocabulary entries, 526 grammar patterns, and 214 radicals. [All-level migration](../../supabase/migrations/20261208000000_all_levels.sql) · [Import workflow](../database.md)
5. **Turn practice into a quiz session.** Practice Studio gained subject and level combinations, one submission per quiz, early submission, and a Back prompt with keep, submit, and discard options. Reading and Listening gained separate screens for their future content. [Practice screens](../../src/StudyScreens.tsx) · [Quiz API](../api.md)
6. **Reduce repeated library work.** TanStack Query caches public library requests in memory. A grouped database query returns the level counts in one response, and the app carries a small dataset snapshot to show counts immediately. The library navigation also puts Radical alongside Kanji, Vocab, and Grammar. [Library data](../../src/libraryData.ts) · [Library query migration](../../supabase/migrations/20261209000001_library_queries.sql)
7. **Build the learning engine.** Practice now combines catalog-generated questions with original grammar and reading exercises across N5 through N1. The app scores typed kana and sentence ordering, schedules reviews with FSRS, prioritizes missed formats in focused practice, and runs timed mock tests with section scores. [Learning engine](learning-engine.md)
