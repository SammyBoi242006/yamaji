# Yamaji N5 Phase 3 multimodal learning

## Infrastructure audit

The workspace uses Expo SDK 58.1.1 and React Native 0.88.1 with Expo Audio 58.0.12, Expo Speech 58.0.4 and Expo File System 58.0.17. The installed native API declarations provide recorded-media status, playback position, pitch correction, audio-session controls, recorder duration and permission checks. Phase 2 already had typed lesson activities, a scrollable player, an audio focus helper, optional transcript assistance, AsyncStorage draft recovery, and version-pinned course runs. The server owns question assessment, attempt deduplication, mastery and revision. Existing language policies grade contextual English separately from Japanese form.

Published teaching examples and expanded preview activities use device speech. No reviewed audio files or approved media URLs were found in the repository. Some teaching blocks supplied full authored readings, while earlier code generally spoke the display string. The old audio cache attempted downloads without eviction or integrity checks. Recording used a local temporary file with no explicit discard action or provider-driven duration. Expo config enabled the microphone, but the generated Android main manifest removed RECORD_AUDIO.

## Implementation

- `src/audioPlayback.ts` owns the active course playback stream. Recorded playback uses Expo Audio and a real position and duration. Device speech uses an available Japanese voice, preferring ja-JP. Its rates are labelled Very slow, Slow and Normal. TTS exposes stop and replay. Recorded clips also expose pause and resume. Central focus cancels old playback and awaits audio-session cleanup when another player or the recorder takes ownership.
- `src/audio/cache.ts` and `cachePolicy.ts` handle eligible HTTPS media by opaque asset ID and version. The cache deduplicates downloads, checks nonzero size and the supplied byte count or MD5, evicts expired and oldest files, and pins files during playback. Defaults are 24 MiB retained, 4 MiB per item and 30 days. Streaming remains available after ordinary cache failures. Integrity failures do not silently reuse a damaged download. The retained size cap applies after download. Native TTS availability offline depends on the installed voice. Browser playback uses its own media stack and does not use the native filesystem cache.
- `CourseAudio.tsx`, `DialoguePlaybackPanel.tsx` and the lesson registry expose actual playback states and errors, restricted speed choices, replay, independent playback of teaching examples, and authored dialogue roles. Whole dialogue advances on provider completion. During independent listening the client UI hides transcripts and reading support. Formal assessment authoring requires a reviewed fixed asset. TTS prompts carry speech text on-device for synthesis and should not be treated as tamper-resistant assessment content.
- `src/audio/useShadowRecording.ts` and `SpeakingPractice.tsx` implement optional microphone permission, recording, provider-based duration, comparison, retry and discard. Recordings are local and temporary. They are removed on exit, backgrounding, discard or replacement, with a startup sweep for abandoned native clips. No audio is uploaded and no score is inferred. Only a deliberate Record action requests permission. The Expo config now explicitly declares Android RECORD_AUDIO, and the stale generated manifest was corrected locally. Existing builds must be rebuilt for the manifest change. The iOS Expo plugin already supplies the microphone usage description. Background recording and playback remain off.
- `kanaInput.ts`, `japaneseInput.ts`, `AnswerArea.tsx` and the course state hook support native input and authored romaji-to-hiragana or romaji-to-katakana assistance. Raw typing stays intact while the preview renders separately. Incomplete romaji blocks submission. The existing WanaKana 5.3.1 evaluator dependency is now pinned in the client as well. The server converts the declared mode and uses the same evaluator, records input mode and completed playback count, and suppresses assessed production evidence and FSRS for transliterated responses. Assistive conversion is disabled on formal assessments. Titles never imply kanji selection or grammar correction.
- The course service omits potentially revealing context from active listening payloads, redacts assessment help, and protects required audio from an incorrect Skip result. A timed run cannot start with required audio in its bank, allowing the untimed learner to pause and return without failure caused by a technical interruption. The existing published and timed optional activities remain available. The published inventory remains 39 teaching lessons. No database migration, learning engine or scheduler was added.
- Course preferences are stored alongside the existing journal fields. Instructional autoplay, speech speed and furigana keep their original controls. Pronunciation settings now also include permitted default text input, a download toggle and an optional recording toggle.

## Development references and source inventory

The reference source is `supabase/functions/api/services/course/fixtures/multimodal.ts`. Its lessons and activities stay outside the published registry.

| Reference | Implementation and asset status |
| --- | --- |
| A · First sounds | Existing five-vowel and K-row content, an audio-to-kana example, native and assisted typing. Japanese device speech is available where the OS has a voice. Reviewed vowel recordings remain unavailable. |
| B · Familiar vocabulary | 水, 本 and パン with contextual speech scripts, word-to-form recognition, meaning, lexical recall and single-word dictation. |
| C · Daily actions | Sentence comprehension, explicit particle blanks, sentence dictation, typed production and time extraction. Authored alternatives include equivalent mixed kana and kanji. |
| D · Sound contrasts | Reviewed-asset validation and a sound-discrimination activity contract are in place. The long-vowel and small-っ reference stays unassigned while reliable recordings are unavailable. |
| E · Café dialogue | Three stable lines, two named speaker roles, whole and individual playback, recognition, appropriate response and post-answer transcript. Both roles share device speech. Distinct reviewed voices remain unavailable. |
| F · Shadowing | 日本語を勉強します with device model audio, optional recording, review and deletion. |

Device speech is the only authored Japanese audio source in this workspace. The service also accepts approved recorded, generated or registered bundled assets and temporary user recordings. No existing curriculum files were transcribed, synthesized or published as reviewed assets. Dictation metadata supports levels 1–6. This sample contains word and sentence dictation. Expanded difficulty banks, human reviewed recordings and comprehensive linguistic policy remain future authoring work.

## Changed files

| Area | Added | Updated |
| --- | --- | --- |
| Client audio | `src/audio/browserRecorder.ts`, `cache.ts`, `cachePolicy.ts`, `focus.ts`, `preferences.ts`, `useShadowRecording.ts`, `voice.ts`, `src/DialoguePlaybackPanel.tsx`, `src/SpeakingPractice.tsx` | `src/audioPlayback.ts`, `src/CourseAudio.tsx`, `src/Pronunciation.tsx` |
| Player and preferences | `src/lesson/japaneseInput.ts` | `App.tsx`, `src/Journal.tsx`, `src/Learn.tsx`, `src/lesson/AnswerArea.tsx`, `LessonFeedback.tsx`, `QuestionActivity.tsx`, `TeachingActivity.tsx`, `useCourseRun.ts` |
| Course and evaluator | `_shared/kanaInput.ts`, course `audioPolicy.ts` and `fixtures/multimodal.ts`, Smart `courseInput.ts` | Shared `course.ts` and `smart.ts`, course `model.ts`, `multimodal.ts`, `n5-syllabus.ts`, `presentation.ts`, `progression.ts`, `service.ts`, Smart `evaluation.ts` and `session.ts` |
| Build | — | `package.json` and `package-lock.json` pin WanaKana 5.3.1. `app.json` declares Android microphone permission. The local generated Android manifest was corrected as well. |
| Verification | `tests/course_playback.test.mjs`, `tests/phase3_audio.test.mjs`, `supabase/functions/api/services/course/phase3_multimodal_test.ts`, this report and 12 captures | — |

## Verification and acceptance

- **Passed** TypeScript, generated N5 catalog validation and 39 automated tests. The suite covered versioned cache keys, integrity and eviction rules, download deduplication, play and pause with simulated native events, stale callback cancellation, interruption, dialogue sequencing, transliteration, evidence boundaries, prior course editions and PostgreSQL-backed course progression. The database tests used PGlite.
- **Passed in Edge** The actual lesson UI rendered with local fixtures. Verified sound recognition controls, missing-Japanese-voice recovery, transcript assistance, mixed-script dictation alternatives, incomplete romaji gating, live kana conversion, assisted feedback, and transcript visibility in the café dialogue. A denied microphone still allowed the learner to skip. A separate permission-granted run used a synthetic microphone input to exercise real browser recording, playback and local URL revocation on discard. Physical microphone and loudspeaker behavior remain unverified.
- **Built and audited** Android and iOS Expo exports and the Android x86_64 debug APK. The APK installed on the Android test emulator, and Android reported the registered `android.permission.RECORD_AUDIO` permission. The prior attempt to start a native Metro fixture was blocked by local execution policy. An iOS device or simulator was unavailable. The native lesson playback, interruption, Japanese IME and microphone cases remain open.

| Acceptance area | Status |
| --- | --- |
| Central ownership, cancellation, loading, errors and provider progress | Implemented. Simulated native events and real browser file playback covered the core transitions. Incoming calls, headphone changes and native audio-session behavior remain untested. |
| Word and sentence pronunciation | Implemented for Japanese device voices and assigned assets. Edge did not expose a Japanese voice, so the missing-voice path was verified. Audible Japanese playback and iOS silent-mode behavior remain unverified. |
| Listening, dictation and dialogue | Browser verification covered transcript-assisted sound recognition, dictation and dialogue. The activity contract also supports word recognition, audio meaning, sentence comprehension, practical details and appropriate replies. Development dialogue shares one TTS voice. Reviewed sound contrasts and formal audio require assets. |
| Transcript policy, replay, language and evidence | Verified transcript hiding and assisted reveal, English meaning credit, accepted Japanese spelling alternatives and separate form requirements in the browser and automated tests. |
| Native Japanese input and romaji assistance | Controlled native text input is wired, and browser typing and automated transliteration passed. Japanese IME composition and candidate selection await native verification. |
| Cache and offline recovery | Implemented cache validation, eviction, earlier file reuse and preloading of current and next eligible teaching audio. Offline runs permit playback and edits to unqueued drafts while submission waits for sync. Native disk caching and airplane-mode playback remain unverified. |
| Recording, privacy and comparison | Verified browser permission denial, synthetic capture, real playback and discard. Speaking is optional and provides self-comparison without a numeric evaluation. Native recording remains unverified. |
| Journey, player and existing app | The Phase 1 path and Phase 2 player remain in use. The automated journey and course regressions passed. A browser regression also saved onboarding, opened all six workspace tabs and confirmed that the selected theme persisted after reload. The published inventory remains 39 teaching lessons. |

The evaluator still uses authored alternatives and task-specific normalization. Phonetic transliteration does not correct spelling or infer kanji. It keeps incomplete consonants pending and preserves meaningful distinctions like small っ. For example, the literal katakana result of `koohii` is コオヒイ. Tests confirm that an English translation may receive meaning credit without establishing Japanese dictation accuracy.

## Rendered captures

- [Sound recognition](n5-multimodal-qa/01-sound-recognition.png) · [Missing audio](n5-multimodal-qa/02-dictation-unavailable.png)
- [Dictation input](n5-multimodal-qa/03-dictation.png) · [Dictation feedback](n5-multimodal-qa/04-dictation-feedback.png)
- [Romaji preview](n5-multimodal-qa/05-romaji-preview.png) · [Assisted evidence](n5-multimodal-qa/06-assisted-feedback.png)
- [Café dialogue](n5-multimodal-qa/07-cafe-dialogue.png) · [Dialogue transcript](n5-multimodal-qa/08-dialogue-transcript.png)
- [Shadowing](n5-multimodal-qa/09-shadowing.png) · [Microphone denied](n5-multimodal-qa/10-microphone-denied.png)
- [Synthetic recording test](n5-multimodal-qa/11-shadowing-recording.png) · [Recording comparison](n5-multimodal-qa/12-recording-comparison.png)
