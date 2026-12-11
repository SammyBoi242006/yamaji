# Yamaji backend data tools

Prisma is used only in a trusted Node.js environment for database maintenance and dataset imports. It is not bundled in the Expo app. The app must never receive the database password or a Supabase secret/service-role key.

Copy this file to backend/.env and set DATABASE_URL to the Supabase session-pooler URL and DIRECT_URL to its direct PostgreSQL URL. Generate Prisma Client with npm install and npm run generate. The checked-in Supabase migrations are the deployed schema source. Run npm run seed:n5 to idempotently insert processed N5 records through Prisma.

The repeatable Python normalization step is python scripts/process_n5.py from the repository root. The checked-in processed snapshot can also be applied through Supabase CLI migrations, so importing the initial public learning content does not require exposing a privileged key to the phone app.
