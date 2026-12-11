# Running and maintaining Yamaji

## Run locally

1. Install a Node.js version supported by the Expo SDK in `package.json`. Run `npm ci` from the repository root.
2. Copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` on separate lines. The API URL follows from the Supabase URL. Set `EXPO_PUBLIC_API_BASE_URL` if the app should use another API host.
3. Run `npm start` for Metro and open the app in a compatible Expo client or development build. Run `npm run android` or `npm run ios` to build a native development app with the relevant platform SDK. On Windows, the local native build target is Android.
4. For an Android build that runs with Metro stopped, connect a device with USB debugging and run `npm run android:standalone`.

Configure the Google OAuth client and redirect URLs before exercising Google sign-in. Expo Go and iOS use browser sign-in. The installed Android build can use the Kotlin account chooser. Keep database credentials and Supabase privileged keys in server-side environments. The Edge Function uses its server-side service-role key for account deletion and to derive the quiz ticket encryption key. [Environment template](../../.env.example) · [Account setup](../api.md#account-setup)

## Check a change

| Check | Command or exercise |
| --- | --- |
| Mobile TypeScript | `npx tsc --noEmit` |
| Edge Function types | `deno check supabase/functions/api/index.ts` |
| Android and iOS bundles | `npx expo export --platform android --platform ios` |
| API request and response shapes | Import the [v1 Postman collection](../../tests/postman/yamaji-api-v1.postman_collection.json) and follow the [API guide](../api.md#deploy-and-exercise). |
| Library on a cold start | Open Kanji, Vocab, Grammar, and the Radical index. Confirm totals appear immediately and Vocab fits on one line. Repeat with the counts request unavailable, then with a working endpoint. Search and check that the count matches the filtered results. |
| Library on a revisit | Open a collection, open a study card, go back, and reopen it. Inspect requests if needed to confirm a fresh cached response is reused. |
| Quiz | Start a single-subject and a mixed quiz. Check that selecting answers reveals no corrections. Finish one quiz, submit one early, and exercise each Back dialog option. Check that only submitted sessions appear in Stats. |

## Publish database and API changes

Changes to SQL functions and indexes belong in a new timestamped file in `supabase/migrations/`. Verify the migrations in a local database, then apply them with `supabase db push --linked` against the intended project. Deploy the Edge Function with `supabase functions deploy api --project-ref <project-ref>` after the migrations are applied. The Practice Studio and grouped counts require the corresponding API routes. [SQL migrations](../../supabase/migrations/) · [Deployment reference](../api.md#deploy-and-exercise)

## Refresh the study catalog

1. Record the source revisions and attribution in `datasets/sources.json`. Use the Python pipeline and review the generated SQL before publishing future content changes.
2. After applying the new content to a verification database, run `select * from public.library_level_counts();` and `select count(*) from public.radicals;`.
3. Copy those values into `libraryCountSnapshot` in `src/libraryData.ts` and include the updated snapshot in the next app build. The live response reflects deployed content independently of the bundled snapshot.

[Source registry](../../datasets/sources.json) · [Detailed import workflow](../database.md) · [Count snapshot](../../src/libraryData.ts)

## Troubleshooting

| Symptom | Where to check |
| --- | --- |
| Library totals stay at the bundled values | Check whether `/library/counts` is deployed and its `library_level_counts()` database function exists. The Radical index receives its live count from the paginated `/radicals` response. |
| A quiz will not start | Check the API version, the quiz sampling migration, and the Edge Function logs. If only one combination is affected, verify content exists for the selected subjects and levels. |
| A quiz ticket cannot be verified | Start a new quiz after an account change or a server key change. The current ticket is tied to the original identity and encryption key. |
| A card has no Japanese voice | Open Pronunciation settings and check for a device voice that supports Japanese. |
| Practice history differs between devices | The journal is stored on each device. Supabase stores the account and onboarding profile. |
