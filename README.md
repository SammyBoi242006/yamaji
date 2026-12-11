# Yamaji

An independent Japanese study app built with Expo, React Native and TypeScript. The study library uses Supabase content across N5 through N1. JLPT level labels are approximate practice groupings; JLPT does not publish official vocabulary, kanji, or grammar lists.

## Run locally

Use a Node.js version supported by Expo SDK 58. Install with `npm ci` and run `npm start`. Scan the QR code with Expo Go on your Android phone or with the Camera app on your iPhone. Use an Expo Go version compatible with SDK 58. Run `npx tsc --noEmit` to type-check and `npx expo export --platform android --platform ios` to bundle both targets.

For a locally installed Android app that opens with Metro stopped, connect the phone with USB debugging enabled and run `npm run android:standalone`. This builds and installs a release variant with the JavaScript bundle inside the APK. Use `npm run android` for development with Metro and Fast Refresh.

## Screen map

| Reference flow | Yamaji frontend |
| --- | --- |
| Home and rank | Study room with a daily practice session, level progress, daily kanji and a local study profile |
| List | Supabase-backed kanji, vocabulary, grammar, and radicals with level filters and related content |
| Learning | Smart Learning on Home, plus mixed exercises, contextual reading, and timed mock tests in Practice Studio |
| Learn | N5 Japanese Foundations with a versioned roadmap, adaptive lessons, chapter checkpoints and a written final assessment |
| Stats and history | Accuracy, answers, practice duration, category filters and dated session history |
| Profile and achievements | XP from correct answers, ranks, study streaks and earned milestones |
| Kanji TV and game | A locally rendered kanji slideshow and seasonal Japanese–English matching game |
| Settings | Appearance, practice level, reading visibility, privacy information and a confirmed journal reset |

The screenshots informed the feature inventory. The visual references were [Alisa Faultcore’s dictionary concept](https://dribbble.com/shots/11351288-Dictionary-app-concept) and [Michael Meister’s Tanukiwi Kana](https://dribbble.com/shots/17014816-Tanukiwi-Kana-a-mobile-app-for-learning-Hiragana-and-Katakana). The mountain print and application mark were created for Yamaji. The phone interface uses a single column and five bottom tabs.

## Where to make changes

The [development guide](docs/development/README.md) documents the project’s history, architecture, feature flows, and maintenance process.

- `src/study.ts` contains the sample material, session types and quiz generator.
- `src/Home.tsx`, `src/StudyScreens.tsx` and `src/FieldExercises.tsx` implement the learning flows.
- `src/Journal.tsx` persists preferences, learned entries and completed sessions with AsyncStorage. It renders statistics, achievements, profile and settings.
- `src/auth/` contains the Google sign-in and onboarding screens. `src/api.ts` connects the phone app to Supabase Auth and the versioned learning API.
- `src/ui.tsx` defines the shared typography, colors and controls. `App.tsx` manages navigation, responsive layout and Android back actions.

## Preparing a Play release

The phone app implements Google sign-in through Supabase Auth and saves onboarding preferences to the user's protected profile. The installed Android app uses Google’s native account chooser. Set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` to the Web OAuth client ID configured in Supabase and register an Android OAuth client in the same Google Cloud project for `app.yamaji.study` and the SHA-1 of the APK signing certificate. Expo Go and iOS use the browser sign-in flow. Learning content comes from the versioned Supabase Edge Function API. Japanese speech uses the device's speech provider. Learn requests microphone access when the learner selects **Record my voice**. Recordings remain in temporary device storage for playback during the activity. The Android configuration disables automatic app backup and blocks unused storage, notification, overlay and advertising-ID permissions. [Learn multimodal development notes](docs/development/n5-curriculum-v2.md)

The app name and Android package ID are working choices. Confirm both before the first upload. Settings reserves entries for the privacy policy and terms of use. Add the approved documents and publisher contact before submitting to Play.

Because the app creates accounts, Settings includes in-app account deletion. Before publishing, configure a public account-deletion request page and set `EXPO_PUBLIC_ACCOUNT_DELETION_URL`; enter that same working URL in Play Console. Complete the Data safety and account-deletion declarations to match the app's actual Supabase profile data and local-only study history.

## Study database

The Supabase PostgreSQL schema, Prisma import tooling, Python processing pipeline, source licenses, migration workflow and API/Postman instructions are documented in [docs/database.md](docs/database.md) and [docs/api.md](docs/api.md). The linked database contains 2,680 kanji with stroke order, 7,811 vocabulary entries, 526 grammar patterns and 214 radicals. Practice questions are generated from the learning content.

OpenJLPT, KANJIDIC2 and KanjiVG supply the study data. License notices and source versions are in LICENSES/ and datasets/sources.json.

For the version submitted, inspect the release manifest and bundled SDKs, confirm the current target API requirement, complete Data safety, content rating, intended audience and ads declarations, and test the signed Android App Bundle on devices. The developer account and release track determine applicable testing requirements. [Google Play review preparation](https://support.google.com/googleplay/android-developer/answer/9859455) · [Developer Program Policy](https://support.google.com/googleplay/android-developer/answer/18265346)

