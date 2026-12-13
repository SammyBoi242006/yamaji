# Yamaji N5 educational content and evaluation

Phase 4 adds a typed authoring contract, a publication gate, structured grading evidence and a development benchmark to N5 Learn. The published course remains edition 3, with 39 teaching lessons, 12 checkpoints and a final. The benchmark does not appear in course progress or in production selection.

## Educational content audit

The audit counts assessment items in lesson practice, checkpoints, optional scored-format audio practice and the final. It counts each edition separately because editions share some content.

| Measure | Published v3 | Curriculum preview v5 |
| --- | ---: | ---: |
| Assessment items | 219 | 688 |
| Ordinary choice and typed items | 142 choice, 77 typed | 332 choice, 248 typed |
| Tile ordering | 0 | 30 |
| Optional audio questions using device speech | 0 | 78 |
| Required audio questions | 0 | 0 |
| Ungraded listening and speaking blocks | 3 | 13 |
| Duplicate IDs, exact prompt/context/key duplicates, duplicate options | 0 each | 0 each |
| Repeated prompt text with distinct context or keys | 0 | 3 |
| Questions that repeat the context of a worked example | 5 | 54 |
| Missing keys or blank feedback | 0 | 0 |
| Typed items with one explicitly listed response form | 45 | 150 |
| Objectives without teaching blocks | 0 | 0 |
| Objectives without typed practice labelled as recall | 23 of 39 | 113 of 113 |
| Objectives without an application using authored context or a sentence prompt | 29 of 39 | 89 of 113 |
| Items with an independently documented linguistic review | 0 | 0 |

The recall measure counts the existing role tag and the typed control. The preview places typed retrieval under application and assessment as well. The contextual measure uses explicit context and sentence metadata, so it may miss context written directly into older prompts. The published edition has 39 items labelled difficulty 1, 39 labelled 2 and 141 labelled 3. The preview has 113, 113 and 462 at those levels. These labels follow lesson position and need item-level calibration. Review all 219 published and all 688 preview items before assigning independent linguistic verification.

Two confirmed defects were corrected for new runs that include the affected items. `course:small-kana:core:apply:1` accepted ガッコウ despite asking for hiragana. Version 2 leaves the wrong script ungraded and explains the requested form. `course:object-place:core:recall:0` split 新聞 with a stray space in its explanation. Version 2 fixes the feedback. The audit flags shared worked contexts such as the `location-reading` letter question and the `routine-reading` departure time question for review of the intended scaffolding. All legacy choices carry a general explanation. Their source records lack a dedicated explanation for each distractor. The audit found no other confirmed invalid keys or duplicate options. Naturalness, translation and reading accuracy, unintended correct options, distractor relevance and the precise introduction point of incidental vocabulary still require human review.

The library source contains 674 vocabulary records, 84 kanji, 81 grammar patterns and 1,497 example sentences. Both audited editions map all 839 vocabulary, kanji and grammar references. A linked reference is supplementary and does not establish objective coverage. The separate Kana stroke inventory has 142 entries, including base, voiced and small forms. The structured Learn question bank is authored in TypeScript. The dataset contains zero pre-seeded practice questions. Smart Practice has 10 separately authored N5 items plus questions generated from a learner's catalog and preferences. Phase 4 scopes its new contracts to structured Learn. [Dataset sources](../../datasets/sources.json) · [Catalog generator](../../scripts/build_n5_course_catalog.py) · [Course source](../../supabase/functions/api/services/course/catalog.ts) · [Audit](../../supabase/functions/api/services/course/audit.ts)

## Content and grading architecture

The existing course, chapter and lesson hierarchy supplies the course, section and learning node. Educational objectives bind to a specific curriculum version and lesson. An objective records concepts, prerequisites, target skill, outcome, expected evidence and remediation. Instructional contracts reuse the Phase 2 lesson block union, including examples, readings, contrasts and audio. Viewing a block produces no graded evidence. Assessment documents define a stable question and family ID, content version, objective, cognitive demand, typed response policy and feedback. Choice items require individual distractor metadata. Matching and ordering define tile keys. Written items declare permitted languages and scripts, normalisation, curated alternatives, contextual constraints and diagnostic contrasts. [Authoring types](../../supabase/functions/api/services/course/education.ts)

The existing Smart evaluator remains authoritative. It validates input, applies the item's normalisation rules, grades keyed choices or tiles, and compares typed responses against reviewed forms and known contrasts. It preserves meaningful punctuation, negation, tense, particles, small kana, gemination and vowel length. Case and spacing fold only under the applicable policy. Register, tense and polarity constraints describe what curated forms must demonstrate. The implementation handles them through explicit forms and contrasts. It does not infer full Japanese morphology or sentence equivalence from substrings. Unknown open responses remain uncertain. There is no contextual or external grading provider in this repository. Deterministic evaluation requires no AI call. [Evaluator](../../supabase/functions/api/services/smart/evaluation.ts)

The existing feedback record carries the structured verdict, question and policy versions, objective ID, concepts, intent, verified skills, unresolved skills, diagnostic evidence, hints, assistance and assignment ID. English meaning answers can earn semantic evidence. English glosses, kana-only answers to kanji production, and register mismatches can receive partial feedback without production evidence. Choice and tile responses do not supply independent Japanese production. Revealing support clears mastery evidence. Uncertain and unavailable outcomes generate no learner penalty or FSRS change. The existing player renders feedback after submission, and the existing idempotent database RPC persists the attempt and eligible evidence. [Evidence contract](../../supabase/functions/_shared/education.ts) · [Course integration](../../supabase/functions/api/services/course/service.ts) · [Submission](../../supabase/functions/api/services/smart/session.ts)

## Validation and publication

The validator checks schema and keys, curriculum and concept references, prerequisite sequence, display format, scripts and languages, known conflicts, normalised duplicate options, configured audio inventory and some prompt, context and hint leaks. It flags duplicate and similar prompts and the reuse of worked examples for review. The author records confirmed blockers, including ambiguity, misleading feedback and unresolved licensing. Human pedagogical review can record a reason to approve intentional reuse. The production selector checks these conditions and keeps only the latest eligible version of each stable question. Choice positions are shuffled for new runs and saved with stable option IDs in the assignment snapshot. [Validation](../../supabase/functions/api/services/course/contentValidation.ts) · [Selection](../../supabase/functions/api/services/course/courseEducation.ts)

Publication requires a recorded decision and separate linguistic and pedagogical approval. Audio also needs independent audio approval, provenance, a license and a matching asset in the course's inventory. The rubric defaults to 90 out of 100 and is configurable. It scores linguistic accuracy and answer validity at 20 points each, clarity and alignment at 15 each, and distractors, prerequisites and explanation at 10 each. The score is normalised over applicable dimensions. Unreviewed items have no rubric score. Structural validity does not confirm naturalness, completeness of accepted answers, pronunciation or translation accuracy.

Corrections keep stable IDs and record the replaced version, changed fields and reason. A version-specific withdrawal keeps defective content out of future runs. Active sessions and historical attempts keep their stored snapshots. If a confirmed bad key requires correcting historical evidence, identify affected assignments by `snapshot.question.template` and `snapshot.question.version`, then inspect their joined `smart_attempts` and applied evidence before making a targeted correction. A historical evidence reversal has not been needed or automated in Phase 4. Existing attempts were left intact. [Correction ledger](../../supabase/functions/api/services/course/legacyCorrections.ts)

## Benchmark bank

All 36 benchmark items are drafts with explicit objectives, prerequisites, policies and review status. There are 14 choice, 20 typed, one matching and one ordering item. Seven of those require audio, including sound recognition, meaning, written form, sentence comprehension, price extraction, dialogue and dictation. Twenty-nine items pass structural validation. The seven audio items are blocked pending licensed, reviewed files. No independent language, pedagogical or audio review has been recorded. The invalid fixtures are isolated in the test suite. [Benchmark](../../supabase/functions/api/services/course/fixtures/educationalBenchmark.ts) · [Regression matrix](../../supabase/functions/api/services/course/phase4_education_test.ts)

| Activity | Accepted response | Example diagnosis |
| --- | --- | --- |
| Supply the missing meaning in `___ を飲みます。` | 水, みず or “water” | The response demonstrates the meaning. |
| Type the explicit direct-object marker | を | に can mark a destination in 学校に行きます. Use を to mark what you drink here. |
| Make 食べる polite past affirmative | 食べました or たべました | 食べます shows polite register and non-past tense. Use ました for this past form. |
| Politely request water from café staff | 水をください, お水をお願いします and other listed forms | Naming 水 identifies the drink. A polite request completes the response. |
| Transcribe a short affirmative sentence | 水を飲みます or みずをのみます | “I drink water” expresses the meaning. Japanese transcription remains undemonstrated. The item needs an audio asset. |

## Verification and files

- 36 Deno tests passed, including nine Phase 4 groups and PostgreSQL-compatible PGlite journeys for course editions 3, 4 and 5. The integration ran a candidate through the existing assignment and submission path, simulated a failed commit, retried and checked one attempt and one mastery row. The legacy correction test checked both question snapshots.
- 12 frontend Node tests passed for journey eligibility, playback and kana input. Local browser fixtures covered onboarding, the six tabs, preference persistence, JLPT level selection, the spaced review queue and lesson feedback for semantic credit, accepted alternatives, specific corrections and uncertainty. The audit check, generated reference catalog check, client TypeScript and Android and iOS Expo exports passed.
- Added `education.ts` in both the shared and course modules, plus `contentValidation.ts`, `courseEducation.ts`, `legacyCorrections.ts`, `audit.ts`, the benchmark, the Phase 4 tests and this report. Updated the course model, controller, progression and audio policy, the existing Smart evaluator and submission, the client feedback panel and the subject values in two Phase 3 test fixtures. Deno's workspace lock metadata now includes the existing WanaKana dependency. There is no new dependency or database migration.
- Browser verification used a loopback fixture. The Phase 3 browser regression covered missing Japanese speech, assisted transcripts, romaji, dialogue and microphone permission handling. It recorded and discarded synthetic microphone input. Production authentication, a live Supabase instance, native IME behaviour and actual audio playback on mobile hardware were outside this verification. Phase 5 covers reviewed authoring for the first two units. Phase 6 covers adaptive use of the evidence contracts.

Run the reproducible audit and the reference manifest check from the repository root.

```powershell
deno run --frozen --node-modules-dir=none supabase/functions/api/services/course/audit.ts --check
python scripts/build_n5_course_catalog.py --check
```
