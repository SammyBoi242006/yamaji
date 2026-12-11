# Database and content pipeline

## Services

- Supabase PostgreSQL stores shared learning content.
- Supabase Auth owns user identity. public.profiles references auth.users and has per-user row-level security.
- Prisma 6 is a trusted backend and data-import tool. Prisma is never used from Expo.
- Supabase Storage has a public-read kanji-strokes bucket reserved for licensed stroke SVG files. No media has been uploaded yet.
- User progress remains in device storage for this stage. SQLite sync is later work.
- Postman requests are in tests/postman/yamaji-n5.postman_collection.json.

## All-level content

The December 8 expansion uses the pinned OpenJLPT kanji, vocabulary and grammar files for all five levels. The supplied PDFs add 297 N1 kanji. Shared characters retain their OpenJLPT level. The character columns extracted from the supplied lists are in datasets/processed/pdf-kanji.json. KANJIDIC2 supplies the additional readings, glosses, stroke counts and classical radicals. All 214 classical radical numbers are represented in the index.

Every kanji has ordered KanjiVG SVG paths in stroke_orders.paths and an immutable upstream SVG URL in storage_path. The phone displays the paths in the original 109-unit view box. Adapted diagrams are licensed under CC BY-SA 3.0. Kanji cards display on and kun readings. English glosses remain available for meaning quizzes.

Run `python scripts/build_all_levels.py` to reproduce the expansion migration. It downloads missing pinned inputs into datasets/raw/. For later dataset revisions generate a new migration before applying it to an existing database.

## Initial N5 content snapshot

OpenJLPT commit 0d1d3410bec90bd4098a7c72de820543cb4f707c supplies 84 kanji, 674 vocabulary records, 81 grammar patterns, and 1,497 linked example sentences. These JLPT level groupings are community estimates because JLPT does not publish official vocabulary, kanji, and grammar lists.

The import currently contains no authored practice-question bank. The question and option tables are present for later reviewed/generated question content. The supplied N5 PDF has no source or license information, so it is retained locally and excluded. The supplied sentence-pair TSV has IDs but no contributor/license manifest, so it is also excluded. Example sentences from OpenJLPT retain their Tatoeba IDs.

datasets/sources.json records dataset versions, licenses, download dates, and attribution. The OpenJLPT license, upstream NOTICE, and citation record are in LICENSES/. Preserve its CC BY-SA terms and the source-specific attribution when distributing modified data.

## Layout

    backend/                 Prisma schema and trusted import command
    database/schema.sql      Current SQL schema snapshot
    database/migrations/     Migration workflow note
    database/seeds/          Reproducible N5 seed SQL
    datasets/raw/            Downloaded N5 JSON and local source files
    datasets/processed/n5/   Validated normalized JSON
    scripts/                 Python processing and SQL generation
    supabase/migrations/     Applied schema and N5 content migrations
    tests/postman/           Postman API collection
    docs/                    Data model and operations notes
    LICENSES/                Data licenses and attribution notices

## Refresh N5 data

1. Download the three N5 JSON files from the pinned OpenJLPT commit into datasets/raw/.
2. Run python scripts/process_n5.py from the repository root.
3. Run python scripts/build_n5_seed_sql.py.
4. Review the processed output and license changes.
5. Add a new timestamped migration from the generated SQL and run supabase db push --linked.

The current schema, N5 dataset, and onboarding-profile migration are applied to the Supabase project yamajiData. The migrations enable RLS on all content tables. Anonymous and authenticated clients may read published learning content, while content writes remain restricted to trusted administration. Profile rows are limited to their owner.

The phone app calls the versioned API documented in docs/api.md and uses the Supabase project URL and publishable key. Configure the variables in the root .env.example as local Expo environment values. Never put DATABASE_URL, DIRECT_URL, a Google client secret, or a Supabase secret/service-role key in the phone app.

## Next database-backed app work

The phone library and quiz read N5 through N1 content from the API. The Google provider still needs its Web OAuth credentials enabled in Supabase Auth; Google is currently disabled in project settings. Persistent quiz history and synchronization of local learned markers remain follow-up work.
