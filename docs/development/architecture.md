# Architecture and technology

## Project layers

| Technology | Where it lives | What it does |
| --- | --- | --- |
| TypeScript, React, React Native | `App.tsx`, `src/` | Implements screens, navigation state, the quiz, and shared UI for Android and iOS |
| Expo SDK 58 and Metro | `index.ts`, `app.json`, `app.config.js`, root `package.json` | Registers the app, sets native build metadata, runs development builds, and bundles JavaScript |
| Safe Area Context, Lucide icons, community Slider, React Native SVG | `App.tsx`, `src/ui.tsx`, `src/StudyScreens.tsx`, `src/StrokeDiagram.tsx` | Keeps content clear of system insets, provides icons and the question-count slider, and draws stroke diagrams |
| Expo Speech, Linking, and WebBrowser | `src/Pronunciation.tsx`, `src/StudyScreens.tsx`, `src/api.ts` | Plays Japanese text through device voices and handles browser sign-in and auth deep links |
| Kotlin and the Expo Modules API | `modules/yamaji-google/` | Opens the native Google account chooser in Android builds that include the module |
| AsyncStorage | `src/Journal.tsx`, `src/auth/supabase.ts` | Persists the local study journal and the Supabase Auth session on the device |
| TS-FSRS | `src/learningProgress.ts`, `src/LearningScreens.tsx` | Calculates review intervals from the four recall ratings and persisted card state |
| TanStack Query | `App.tsx`, `src/libraryData.ts`, `src/Library.tsx`, `src/StrokeDiagram.tsx` | Shares in-memory cache entries across library screens and cancels requests for results the app no longer needs |
| Supabase Auth and Supabase JS | `src/auth/`, `src/api.ts`, `supabase/functions/api/_shared/auth.ts` | Handles identity, restores and verifies sessions, and supplies the database client used by the API |
| Supabase Edge Functions and Deno | `supabase/functions/api/` | Serve the versioned HTTP API, validate requests, build and submit quizzes, and read or update profiles |
| PostgreSQL and PostgREST | `supabase/migrations/`, `supabase/functions/api/repositories/` | Store the catalog and profiles, expose authorized queries, and run the SQL functions for counts and quiz sampling |
| Python and Prisma | `scripts/`, `backend/prisma/` | Normalize source data, generate SQL migrations, and support trusted N5 imports |
| Postman | `tests/postman/` | Provides reusable API requests and response checks |

## How the mobile app talks to Supabase

`index.ts` registers the React Native app. `App.tsx` restores the auth session, loads the signed-in profile, and renders onboarding or the five-tab workspace. The app uses a React state stack for navigation, including the Android hardware Back button. Shared controls and the theme live in `src/ui.tsx`.

`src/auth/supabase.ts` creates the mobile Supabase client from the project URL and publishable key. `src/api.ts` wraps JSON HTTP calls and attaches a bearer token when a request needs the user’s identity. The Edge Function routes requests under `/api/v1`, produces a common error format, and uses PostgREST to read or write PostgreSQL. Content routes use the public read permissions on the catalog. Profile operations verify the user and run under row-level security, which limits profile access to the signed-in owner. [API routing](../../supabase/functions/api/index.ts) · [Request authentication](../../supabase/functions/api/_shared/auth.ts) · [Profile controller](../../supabase/functions/api/controllers/profile.ts)

## Where data lives

| Data | Location and lifetime |
| --- | --- |
| Learnable content | PostgreSQL stores kanji, readings, meanings, vocabulary, grammar, sentences, radical relationships, and stroke paths. SQL migrations track schema and content changes. |
| Identity and onboarding | Supabase Auth owns the identity. `public.profiles` stores onboarding fields. The device restores the sign-in session from AsyncStorage. |
| Study activity | `src/Journal.tsx` stores learned markers, submitted sessions, spaced-review card states and ratings, and local study preferences in AsyncStorage. Statistics, streaks, XP, and achievements are derived from that journal. The journal is device-local and is shared by app sign-ins on that device. |
| Active quiz | The quiz component holds the questions and selections in memory. The server returns an encrypted grading ticket. Submission creates a local journal entry. |
| Recently fetched content | TanStack Query holds public library responses in memory. Fresh responses are reused for 30 minutes. Inactive responses are eligible for cleanup after an hour. A full app restart starts a new cache. |
| Initial library counts | `libraryCountSnapshot` in `src/libraryData.ts` ships with the app. It supplies display counts when live data is pending or the counts endpoint is unavailable. |

## From source material to study card

OpenJLPT supplies the original study records and examples. The all-level import adds readings, glosses, and radicals from KANJIDIC2 for supplemental kanji, and ordered SVG path commands from KanjiVG. Python writes normalized records and generates the SQL used by Supabase. Prisma provides a separate trusted import path for the N5 dataset. The library requests the relevant rows and converts them to a common card model. The app renders stroke paths directly with React Native SVG and uses the installed Japanese voice for word and sentence playback. [Source registry](../../datasets/sources.json) · [Content pipeline](../database.md) · [Licenses](../../LICENSES/)
