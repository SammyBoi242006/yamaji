# Yamaji API v1

The API is a Supabase Edge Function at `https://<project-ref>.supabase.co/functions/v1/api/api/v1`. It is split into route dispatch, controllers, services, repositories, and shared auth/HTTP middleware under `supabase/functions/api/`. Supabase PostgreSQL remains the data store. The function accesses PostgREST using the caller's publishable key and forwards a verified user's access token so profile queries remain protected by RLS. Prisma stays in the trusted N5 import workflow; it is never shipped in the phone app.

All list endpoints accept `limit` (1–100) and `offset` (0 or greater) and return `{ data, pagination: { total, limit, offset, hasMore } }`. Content endpoints are public read-only. Responses use short shared-cache headers. Search uses parameterized PostgREST filters, input validation, request rate limits, CORS handling, and structured request logs. Logs exclude request bodies and authorization headers.

## Routes

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/health` | API health and version |
| GET | `/api/v1/kanji?level=N5` | Paginated kanji with readings and meanings |
| GET | `/api/v1/kanji/:id` | One kanji by character |
| GET | `/api/v1/kanji/:id/vocabulary` | Vocabulary related to a kanji |
| GET | `/api/v1/vocabulary?level=N5` | Paginated vocabulary with meanings |
| GET | `/api/v1/vocabulary/:id` | One vocabulary entry |
| GET | `/api/v1/vocabulary/:id/sentences` | Example sentences for a vocabulary entry with an optional `limit` |
| GET | `/api/v1/grammar?level=N5` | Paginated grammar patterns and examples |
| GET | `/api/v1/grammar/:id` | One grammar pattern |
| GET | `/api/v1/radicals` | Radicals and linked kanji |
| GET | `/api/v1/radicals/:id` | One radical and linked kanji |
| GET | `/api/v1/library/counts` | Kanji, vocabulary, and grammar counts by JLPT level in a single response |
| GET | `/api/v1/search?q=食` | Search across kanji, vocabulary, grammar, and radicals |
| GET | `/api/v1/questions?subject=KANJI&level=N5&limit=10` | Generated quiz prompts and answer choices; correct answers are not returned |
| POST | `/api/v1/practice/submit` | Check an answer on the server |
| POST | `/api/v1/practice/session` | Start a quiz for one or more subjects and levels |
| POST | `/api/v1/practice/session/submit` | Submit a quiz and return its answer key for review |
| POST | `/api/v1/practice/learning` | Start an exercise, focused session, or mock test |
| POST | `/api/v1/practice/learning/submit` | Grade ordered responses and return explanations |
| GET | `/api/v1/profile` | Read the signed-in user's onboarding profile |
| PATCH | `/api/v1/profile` | Save onboarding/profile fields for the signed-in user |
| DELETE | `/api/v1/profile` | Delete the signed-in Supabase Auth user and cascading profile data |

Question records are generated from the imported N5 through N1 learning content because the reviewed question bank is empty. `POST /practice/submit` accepts `{ "subject": "KANJI", "level": "N5", "questionId": "...", "optionId": "..." }`. It returns `{ "correct": true }` or `{ "correct": false, "correctAnswer": "..." }`.

The legacy `POST /practice/session` accepts a body such as `{ "subjects": ["Kanji", "Radicals"], "levels": ["N5", "N4"], "count": 10 }`. Submit its `ticket` with an `answers` array of option IDs or `null`. The response contains `correctOptions` in question order.

Practice Studio uses `POST /practice/learning` with `mode: "practice"`, `subjects`, `levels`, and `count`. The `focus` mode also accepts up to 25 pairs of `itemKey` and `type`. The `mock` mode accepts one level and uses fixed section sizes. The start response contains `questions` and an opaque `ticket`. Send the ticket and an `answers` array to `/practice/learning/submit`. Each answer is an option ID for `choice`, a kana string for `kana`, an ordered array of option IDs for `order`, or `null` for an unanswered question. The response contains `results` with `correct`, `choice`, `answer`, and `explanation` for each question. The Edge Function uses its server-side `SUPABASE_SERVICE_ROLE_KEY` to derive an encryption key and binds each ticket to the identity that started the quiz.

Smart Learning uses authenticated `/api/v1/learning` routes for live sessions and server-side mastery, review, and history. See the [Smart Learning API and permissions](development/smart-learning.md#api-and-permissions) for its request flows.

Learn uses `/api/v1/courses` for public course availability and reading material. Learner progression and activity routes require authentication. See the [course endpoints](development/learn-course.md#architecture-and-endpoints) for start, resume, teaching checkpoints, and grading.

Profile routes require `Authorization: Bearer <Supabase access token>`. The profile fields are `display_name`, `onboarding_completed`, `target_level`, `daily_goal_minutes` (5–120), and `preferred_subjects` (one or more of `KANJI`, `VOCABULARY`, `GRAMMAR`). The user id comes from the verified token, never from the request body.

The in-app delete route uses Supabase's server-only `SUPABASE_SERVICE_ROLE_KEY` inside the Edge Function to delete the verified user; it never returns or exposes that key. Account deletion cascades the profile. The phone app also offers a configurable external deletion-help link through `EXPO_PUBLIC_ACCOUNT_DELETION_URL`. A public, working web deletion-request resource and matching Play Console declaration are still required before release.

## Account setup

The mobile login and sign-up screens support email and password through Supabase Auth. With email confirmation enabled, users follow the confirmation link before their first login. Allow `yamaji://auth/callback` in Supabase Authentication → URL Configuration for confirmation links and hosted OAuth. Expo Go uses its own Expo-generated callback URL.

Configure the Google web client in Supabase and set the matching public `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` in the app. For Android's native account chooser, register an Android OAuth client for `app.yamaji.study` and the APK signing certificate’s SHA-1 in the same Google Cloud project. The hosted Google and Apple flows use the callback URL displayed by Supabase. The Apple button becomes available when the Apple provider is enabled in Supabase. Keep provider secrets on the server.

Set `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` on separate lines in `.env.local` and rebuild the APK after changing them.

### Check Google sign-in before distributing an Android build

Run `apksigner verify --print-certs path/to/Yamaji.apk` on the exact APK being distributed. Compare the signer's SHA-1 and package with the Android client in Google Auth Platform → Clients. The project keystore and the machine's `~/.android/debug.keystore` can produce different signatures. For Play installations, check the Play app signing certificate. Use a private release key for production.

If the account picker closes immediately after account selection, check this pairing first. Android can report a cancellation before any token reaches Supabase. Keep the web client ID as the token audience. Confirm that selecting an account opens Yamaji without a browser, that the session survives restarting the app, and that signing out allows a different account.

Google controls the hosted consent screen. Set the app name to Yamaji in Google Auth Platform → Branding and complete Google's [branding verification and publication](https://support.google.com/cloud/answer/15549049) for the public app. The Supabase callback hostname can appear while the app is in testing.

## Deploy and exercise

1. Apply migrations with `supabase db push --linked`.
2. Deploy with `supabase functions deploy api --project-ref <project-ref>`.
3. Import `tests/postman/yamaji-api-v1.postman_collection.json` into Postman. Set `supabaseUrl` and `publishableKey` in a local Postman environment.
4. Run the requests in order. They save sample N5 IDs from list responses for detail routes. The unauthenticated profile requests assert that the API rejects access without a valid Supabase session.
5. Set `EXPO_PUBLIC_API_BASE_URL` only if using a separate API host. By default, the app uses the linked Supabase Edge Function URL derived from its Supabase URL.

Kanji detail responses include `stroke_order.paths`, an ordered array of KanjiVG path commands using a 109 by 109 view box.
