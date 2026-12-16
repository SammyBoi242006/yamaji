# Japanese N5 in Android build 7

The regular Learn screen selects `n5-japanese`, edition 1. The level menu keeps the previous First Steps course under Kana. The old course keys and historical runs are unchanged. The separate `n5-speaking-preview` key still supports owner-only C1 development. No preview setting is required for the public edition.

## Curriculum

The ten instructional sections contain 44 units and 220 lesson nodes. The five stages are Discover, Understand, Practise, Apply and Checkpoint. A separate section assessment follows each last unit. The final two chapters each contain four revision activities and a 20-item written practice exam with an optional 30-minute timer. These are abbreviated practice forms. Listening uses optional device speech and contributes no assessment credit.

The authoring files are `n5-c1.ts`, `n5-material.ts`, `n5-course.ts` and `n5-mocks.ts` in the API course service. The vocabulary lists contain 196 distinct forms. The approved inventory contains 80 kanji. Human language review, reviewed audio, exhaustive vocabulary and grammar coverage and full-length mocks remain outstanding.

## Progression and testing

All five lesson stages must be completed before a section assessment. Section 1 checks 20 objectives. Later section assessments sample the first four objectives per unit with 16 to 24 items. Unit checkpoints are ordinary lesson runs. Missing an assessed objective returns that lesson to the path. A subsequent assessment retains previous credit and uses the alternate item for each unresolved objective. The two written practice exams require at least four correct answers per five-question domain and retry weak domains with the same questions.

Run `deno test --node-modules-dir=none --allow-env --allow-read supabase/functions/api/services/course/n5_live_test.ts` for the local database playthrough. It resumes assignments, skips optional audio, deliberately misses a C1 objective, verifies targeted repair and reaches 100 percent. The public API serves the catalogue and the course roadmap. Progress and lesson runs require an authenticated session.
