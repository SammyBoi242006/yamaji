# Feature walkthroughs

## Study room and short exercises

Home shows the current study level, progress, the daily kanji, and shortcuts into the library and practice. Its quick practice starts five Kanji questions at the current level. The slideshow rotates through the bundled kanji samples. Seasonal Pairs matches bundled Japanese words with English meanings. [Study room](../../src/Home.tsx) · [Short exercises](../../src/FieldExercises.tsx)

## Study library

1. **Choose a subject.** Kanji, Vocab, and Grammar show a catalog total plus all five level counts. The Radical shortcut opens the Radical index. The first render uses the bundled count snapshot. The `/library/counts` response replaces the snapshot for leveled subjects as soon as it arrives. The Radical index starts with 214 and shows the live page total when available.
2. **Open a collection.** Kanji, vocabulary, and radicals load 48 rows at a time. Search for those collections sends a debounced query to the API. Grammar loads its index in pages, then filters the loaded records by pattern, meaning, romanization, or topic on the device. A filtered count appears when the corresponding results are ready.
3. **Open a study card.** The deck reuses the selected page and fetches another page when a learner crosses a page boundary. Kanji cards can show stroke order and linked words. Vocabulary cards request the first example sentence. Grammar cards show formation, notes, and linked examples where available. Radical cards show linked kanji.
4. **Revisit a collection or card.** TanStack Query keys pages by subject, level, offset, and search. Related words, example sentences, and stroke order have their own keys. Opening the same content within the freshness window reuses the previous response. Database indexes support level filtering, ordering, and the relationship lookups used by cards.

[Library screens](../../src/Library.tsx) · [Client queries and count snapshot](../../src/libraryData.ts) · [SQL indexes and grouped counts](../../supabase/migrations/20261209000001_library_queries.sql)

## Practice Studio

See the [learning engine guide](learning-engine.md) for the exercise formats, review schedule, focused practice, and mock-test design.

| Stage | What happens |
| --- | --- |
| Setup | Select any combination of Kanji, Vocabulary, Grammar, and Radicals, along with one or more levels and 5–100 questions. The per-question timer can be disabled. |
| Start | The app posts the mode, subjects, levels, and question count to `/practice/learning`. PostgreSQL samples candidate records and the Edge Function combines them with authored exercises. Radical questions ask for the primary radical of a kanji in the selected levels. |
| Answer | The learner can change their selection until moving to the next question or until time runs out. Choices stay in component state. A timed-out question can advance with a chosen answer or an empty answer. |
| Submit | The last question offers **Submit quiz**. **Submit early** sends the recorded answers. The Edge Function validates the ticket, grades each response in order, and returns explanations. Grading takes no catalog query. |
| Leave | The in-app Back button and Android system Back open the same prompt. **Keep practicing** resumes the quiz. **Submit and end** opens the review. **End without submitting** discards the quiz. Switching tabs or opening the profile also uses this guard. |
| Review | The app reveals the score, answers, and corrections. Unanswered questions count toward the full quiz total and appear as unanswered. The session is saved in the journal and can be reopened from Stats. |

The ticket is encrypted by the Edge Function and bound to the caller’s identity. The app gets the answer key only on submission. Reading opens a level selector and passage exercises. Listening opens its own screen while audio exercise content is pending. Japanese text playback on study cards is a separate device feature.

[Quiz controls and review](../../src/StudyScreens.tsx) · [Session service](../../supabase/functions/api/services/practiceSession.ts) · [SQL sampler](../../supabase/migrations/20261209000000_practice_session.sql) · [API contract](../api.md)

## Statistics, profile, and settings

Stats reads submitted sessions from the journal, filters mixed sessions by their included subjects, and shows accuracy and history. The profile uses correct answers to calculate XP, and achievements use journal milestones. Settings handles theme, study level, reading visibility, speech speed, journal reset, sign-out, and account deletion. Deleting the account removes the Supabase identity and its associated profile, then clears the local journal. [Journal, statistics, and settings](../../src/Journal.tsx) · [Pronunciation controls](../../src/Pronunciation.tsx)
