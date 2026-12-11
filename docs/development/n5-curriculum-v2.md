# N5 curriculum V2 development

## Edition 5

The preview implements all 126 entries in the curriculum outline across 12 chapters. There are 113 teaching lessons, 11 chapter checkpoints, an N5 practice assessment, and a final readiness assessment. The first chapter has 18 entries, Chapters 2–11 have 10 each, and the last chapter has eight. The roadmap counts assessments in progress and shows the final in the last chapter. [Full lesson inventory](n5-lesson-inventory.md)

| Batch | Chapters | Main additions |
| --- | --- | --- |
| 1 | Writing Foundations | Kana instruction, stroke order, word reading, recognition, dictation and a first speaking activity. |
| 2 | Introductions and Identity, People and Relationships | Identity and family profiles, polite exchanges, ages, person counters and fictional introductions. |
| 3 | Numbers and Time, Everyday Objects and Places | Time and number listening, date readings, schedules, demonstratives and room descriptions. |
| 4 | Daily Routines, Food and Shopping | Affirmative and negative verbs, independent sentence production, dictation, prices, counters, menus and shop dialogue. |
| 5 | Describing the World, Talking About the Past | Adjectives, comparison, weather, diary comprehension and polite and plain conjugation. |
| 6 | Connecting Actions, Getting Around | Requests, rules, permission, transport, directions and original travel information. |
| 7 | Foundations in Practice | Cumulative workshops, reading and listening labs, an integrated mission, timed or untimed practice, and a 24-question written readiness assessment. |

The lesson authoring model supports Japanese character and vocabulary recognition, reverse vocabulary, kanji readings, fill-in-the-blank, Japanese typing, sentence ordering, contextual reading, listening recognition, listening comprehension, dictation, and speaking. Each chapter includes optional listening. Speaking activities in the communication lessons use the same on-device recorder. Some ordering prompts accept multiple natural Japanese word orders. The direct-object lesson separately asks what was heard, what the spoken Japanese wording was, and how to express the English meaning in Japanese.

Each expanded checkpoint samples every teaching lesson in its chapter. Failed checkpoints retain demonstrated objectives for focused retry. The practice assessment includes optional audio and supports a server-controlled 18-minute mode. The attempt deadline persists when the learner leaves and returns. The written score includes unanswered written items after time expires. Optional listening attempts never enter the written score. The final uses 24 new written items and shows raw results by skill, independent responses, and objectives to revisit. It assesses language knowledge and reading, with the listening practice available separately inside the course. The time limit is a Yamaji practice setting. [Official JLPT item categories](https://www.jlpt.jp/e/guideline/testsections.html)

Edition 5 keeps earlier versions available for unfinished runs. The expanded editions retain their own completions, and Smart Learning retains earlier attempt history, mastery and FSRS records. The new final reports readiness from its own edition. The updated reference map preserves all 839 pinned entries. That reference count covers 674 vocabulary, 84 kanji and 81 grammar entries, and is distinct from the set of objectives directly taught and assessed.

### Preview and release

Set `YAMAJI_N5_CURRICULUM_PREVIEW=true` on a local or staging Edge Function and apply the new course migrations. The default hosted edition remains gated separately. The preview uses Japanese device speech for informal listening. Qualified Japanese-language review, physical-device verification and reviewed recordings for formal listening and sound discrimination are pending. The current final reports raw written performance. It has no calibrated JLPT scaled score, validated retention estimate or speaking proficiency measure. Handwriting has stroke-order instruction in Writing Foundations, with recognition still outside this edition.

## Course audit

Edition 3 contains 39 teaching lessons, 12 chapter checkpoints and a cumulative final. The authoring audit used the two curriculum files, the N5 reference generator, and the existing assessment and session tests. A lesson’s related catalog entries can support study. Coverage in a reference list and demonstrated ability to use an entry are separate measures.

| Published chapter | Existing lesson IDs | Finding for the expanded curriculum |
| --- | --- | --- |
| Japanese Writing Foundations | `hiragana`, `katakana`, `voicing`, `small-kana`, `long-vowels` | One chart presented nearly an entire script. Modified forms appeared around the script boundary. The first hiragana lesson had optional audio and speaking with no graded audio evidence. |
| Introductions and Identity | `greetings`, `identity-desu`, `identity-questions` | Start with register, identity and polite nouns separately. Give negatives and first-meeting exchanges their own practice. |
| People and Relationships | `family`, `possession`, `together` | Separate terms for one’s own family and another person’s family. Introduce ages and person counters before the household mission. |
| Numbers and Time | `numbers`, `calendar`, `clock` | The current sequence teaches large numbers and item counters alongside the basics. Split number ranges and separate dates, times and durations. |
| Everyday Objects and Places | `demonstratives`, `existence`, `location-reading` | Teach common objects first. Stage pronoun demonstratives, noun modifiers, position words and the two existence verbs. |
| Daily Routines | `polite-present`, `object-place`, `routine-reading`, `contextual-verbs` | The current objective joins を and で. Teach each separately and keep contextual meaning credit distinct from Japanese form credit. |
| Food and Shopping | `food-orders`, `prices`, `preferences` | Introduce food, drinks, counters and menu literacy before combining them in a shopping or ordering scenario. |
| Describing the World | `i-adjectives`, `na-adjectives`, `comparison` | The existing chapters group adjective forms tightly. Introduce noun modification, negatives and past forms before extended descriptions. |
| Talking About the Past | `polite-past`, `past-description`, `past-reading` | The sequence introduces polite past forms. The full brief also needs staged plain affirmative, negative and past forms and a diary task. |
| Connecting Actions | `te-forms`, `te-requests`, `actions-in-progress` | The existing lessons group several conjugation classes and pragmatic uses. Teach the form first, then sequence, requests, permission and prohibitions. |
| Getting Around | `destinations`, `directions`, `travel-plan` | Introduce transport vocabulary, clarification and timetables before a complete journey. Revisit destination and means particles in context. |
| Foundations in Practice | `make-plans`, `notices`, `integrated-production` | The final chapter has limited reading and guided production. It needs cumulative workshops, reviewed listening and a readiness report. |

The dataset contains 674 vocabulary entries, 84 kanji and 81 grammar entries. The current N5 plans call for more vocabulary and kanji than the pinned dataset provides. The expanded Writing Foundations preview remaps all 839 existing reference entries with no duplicated catalog IDs. Kana are a separate writing-system inventory. The remaining course will need a reviewed teaching coverage map and source reconciliation before publication. [Catalog generator](../../scripts/build_n5_course_catalog.py) · [Dataset provenance](../../datasets/sources.json)

## Batch 1 preview inventory

| Sequence | Activity | Independent learning evidence |
| --- | --- | --- |
| 1.1 | First Japanese sounds | Write vowel and K-row kana in familiar words. |
| 1.2 | The S and T rows | Read and type the rows, including し, ち and つ. |
| 1.3 | The N and H rows | Write words with N and H sounds and distinguish visually similar kana. |
| 1.4 | The M and Y rows | Read and type full-size M- and Y-row kana. |
| 1.5 | The R and W rows and ん | Write familiar words and recognize a separate nasal beat. |
| 1.6 | Hiragana reading workshop | Apply the script across rows and recognize common confusions, including ぬ and め. |
| 1.7 | Voiced and semi-voiced hiragana | Use dakuten and handakuten to read and write familiar words. |
| 1.8 | Small kana and Japanese sound timing | Preserve small kana, long vowels and doubled consonants. |
| 1.9 | First katakana sounds | Match and write A- and K-row katakana. |
| 1.10 | Katakana S and T rows | Read basic loanwords and distinguish シ from ツ. |
| 1.11 | Katakana N and H rows | Read and type common labels and identify the character-sound pairs. |
| 1.12 | Katakana M and Y rows | Read and write familiar labels and names. |
| 1.13 | Katakana R and W rows and ン | Read R- and W-row words and distinguish ソ from ン. |
| 1.14 | Voiced katakana | Type signs and loanwords with voicing marks and the P row. |
| 1.15 | Katakana sound combinations | Write loanwords with long vowels, small kana and consonant holds. |
| 1.16 | Reading real-world Japanese | Retrieve information from an original station sign, a menu and a shelf label. |
| 1.17 | First spoken Japanese mission | Choose appropriate greetings and type a polite thank-you. Speaking and the practice audio are optional. |
| 1.18 | Writing Foundations checkpoint | Demonstrate written knowledge from all 17 objectives and earn chapter credit. |

Every teaching lesson has original explanations, worked examples, a corrective prompt, a typed application requirement, and two checkpoint candidates. Teaching cards cover all 46 basic kana in each script and 50 marked forms. The existing KanjiVG pipeline supplies 142 bundled stroke sequences, including voiced forms. Reviewed audio is still needed for sound discrimination between きて／きって, おばさん／おばあさん and きょ／きよ. These contrasts are taught in print for this preview. [Authored chapter](../../supabase/functions/api/services/course/n5-writing-v2.ts) · [Stroke generator](../../scripts/build_kana_strokes.py) · [KanjiVG license](../../LICENSES/kanjivg-CC-BY-SA-3.0.txt)

### Assessment and versioning

The 24-question checkpoint samples each of the 17 objectives. Seven additional prompts provide extra coverage. Retries rotate the alternatives and focus on missed objectives. A passing result requires evidence for every objective and at least 80% accuracy on the current assessment. The challenge uses the same written blueprint and marks successfully tested lessons as passed by challenge. Optional audio and speaking leave the course score unchanged.

Editions 1–3 retain their original lesson identifiers and content. Each open run continues with the edition stored on its run row. Preview edition 4 introduces new IDs for the finer-grained writing objectives. Earlier assessment results remain in history and Smart Learning keeps existing mastery and review records. The older writing checkpoint sampled five broad objectives. It grants no automatic credit for the 17 new objectives. Later chapters reuse their existing IDs, and the first introduction lesson follows the new writing prerequisite. Preview edition 4 includes 51 teaching lessons, 12 checkpoints, and the existing final. Chapters 2–12 still use the previous compressed curriculum. [Version registry](../../supabase/functions/api/services/course/catalog.ts) · [Progression rules](../../supabase/functions/api/services/course/progression.ts)

### Media and evaluation

- Expo Speech dynamically finds a Japanese device voice and powers teaching cards and informal practice. The Learn playback service coordinates focus, stops on departure, and offers 0.5×, 0.75× and 1× speeds. The service can play approved, versioned files with Expo Audio, preserve pitch, and cache opted-in reviewed assets in device storage. This batch ships no reviewed audio files.
- Listening recognition, practical listening, dialogue-style comprehension and dictation use the existing Smart Learning assignment and attempt transaction. Public activity cards withhold transcript text from the lesson view until the learner chooses **Use transcript** or submits. Device TTS needs its script in the client and is used for informal practice only.
- A successful replay records the slowest speed used with the answer. Replay and speed changes keep the same scoring rules. Transcript assistance records the attempt without auditory mastery or an FSRS update. Skipped listening contributes no score or evidence. Listening failures leave the learner able to use a transcript or skip.
- React Native text fields support native Japanese keyboards, multiline sentences and explicitly authored kana and kanji variants. The dictation policy normalizes width and ordinary punctuation and keeps distinctions involving kana size, voicing, vowel length and word endings. An English meaning can earn full semantic comprehension credit where appropriate. In Japanese dictation or production, a recognized English meaning gives partial feedback and leaves the production skill unverified. Production in this preview uses constrained prompts with context-specific accepted alternatives.
- The same mastery table distinguishes auditory recognition, listening comprehension and Japanese dictation by skill. Weak or due audio targets feed the existing Smart Learning planner. The follow-up migration lets the planner review material already measured in a course even at a zero new-item limit. Eligibility rules continue to reserve FSRS scheduling for typed responses.
- Speaking uses Expo Audio. Permission is requested only after tapping **Record my voice**. The learner can replay the model and their own recording, or skip speaking. Clips use temporary app storage and are removed on leaving the step or backgrounding. The next speaking session cleans up clips left by an interrupted app process. The lesson evaluates written practice separately from self-guided speaking.

[Expo Audio SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/audio/) · [Playback service](../../src/audioPlayback.ts) · [Evaluation](../../supabase/functions/api/services/smart/evaluation.ts) · [Smart review migration](../../supabase/migrations/20261209000005_smart_existing_evidence.sql)

### Batch 1 preview and verification history

The Writing Foundations preview originally used `YAMAJI_N5_WRITING_PREVIEW=true`. A build containing the Expo Audio and Expo FileSystem native modules is required for device testing. Edition 4 remains available to its existing pinned runs. The preview flag now opens edition 5 for new runs.

The PostgreSQL tests exercise editions 3, 4 and 5 through the final assessment and cover curriculum references, chapter gates, remediation, scoped resumption, Japanese and English answer evidence, persisted review eligibility, and expiration of timed assessment attempts. A mocked React Native interaction check covered audio readiness, speed, transcript visibility, microphone denial, recording cleanup, and skip controls. Android and iOS JavaScript exports and Expo permission introspection passed. Device playback, microphone and IME behavior still require physical-device verification.

~~~sh
npx tsc --noEmit
python -X utf8 scripts/build_n5_course_catalog.py --check
python -X utf8 scripts/build_kana_strokes.py --check
npx --yes deno@2.9.6 check --node-modules-dir=none supabase/functions/api/index.ts
npx --yes deno@2.9.6 test --node-modules-dir=none --allow-read supabase/functions/api/services/course supabase/functions/api/services/smart/smart_test.ts supabase/functions/api/services/learningDeck_test.ts
~~~
