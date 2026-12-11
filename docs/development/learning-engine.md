# Phase 7 learning engine

## Exercises and grading

| Exercise | Input and source |
| --- | --- |
| Kanji meaning and primary radical | Choose from options generated from the selected JLPT levels. |
| Kanji reading | Type an on’yomi or kun’yomi in kana. The prompt specifies which category to use. The server accepts listed variants in hiragana or katakana, including half-width kana, and normalizes dictionary punctuation. |
| Vocabulary recognition and reverse vocabulary | Choose an English meaning for Japanese or a Japanese term for English. The engine excludes distractors with overlapping catalog glosses. |
| Grammar recognition | Choose a pattern for the given meaning. The review includes formation details when the catalog supplies them. |
| Fill in the blank and sentence ordering | Complete an original Japanese sentence or tap its chunks in order. Each exercise includes an explanation. |
| Contextual reading | Read a short Japanese passage and answer its comprehension questions. The starter set contains two passages and four questions per JLPT level. |

PostgreSQL samples catalog entries and can prioritize specific item keys. The Edge Function adds authored material, shuffles choices and sentence chunks, and returns a signed-in-user-bound encrypted ticket. At submission it verifies the ticket and grades the learner’s responses, including exact chunk order for the authored sentences. It returns explanations and scores without reading the catalog again. The app saves the submitted session locally. [Question generator and grader](../../supabase/functions/api/services/learningDeck.ts) · [Authored content](../../supabase/functions/api/services/learningContent.ts) · [SQL sampler](../../supabase/migrations/20261209000002_learning_engine.sql)

## Spaced review and adaptive practice

A missed answer adds a review card, keyed by both catalog item and exercise format. A learner can also add a question from its results page. In **Spaced review**, the learner recalls the answer, reveals it, and chooses Again, Hard, Good, or Easy. TS-FSRS v5 uses FSRS-6 and a 90% retention target. The app previews the actual interval for each rating and persists the new due time, card state, and rating history in AsyncStorage.

**Focused practice** examines the latest 30 submitted sessions. It flags a question format for an item when at least 30% of attempts were incorrect. Unanswered items are excluded from this rule. Focused sessions prioritize those exact items and formats, then fill available space with more questions from the relevant subjects and levels. [Progress rules and FSRS wrapper](../../src/learningProgress.ts) · [Journal persistence](../../src/Journal.tsx)

## Mock tests

Choose N5 through N1 for a 20-question mock test. The first section covers Kanji and Vocabulary with eight questions, the second covers Grammar with eight, and Reading has four. One timer runs across all sections. The default is 15 minutes, with 10-, 20-, and 30-minute alternatives. The test advances one question at a time, supports skipping and early submission, and submits the available answers when time runs out. After submission the review shows raw scores overall and per section, with a filter for missed questions. [Test setup](../../src/LearningScreens.tsx) · [Quiz timer and results](../../src/StudyScreens.tsx)

The mock is a short study assessment with raw scores. Listening and handwriting recognition are reserved for a later release. Phase 8 covers cross-device progress.

## Verification

- Run `deno test supabase/functions/api/services/learningDeck_test.ts` to check grading rules, exact weak-item selection, and mock sections at all levels.
- In the app, submit a mixed quiz, review an explanation, and rate a due card. Reopen the app and confirm that the due date persists. Complete a focused session after missing a question.
- Start a mock test, skip a question, and check that the three section results add up to the overall score. Allow a mock to expire to check automatic submission.
