# Admissions Chat AI

Vite + React + TypeScript admin dashboard backed by Lovable Cloud/Supabase.

## Development

```sh
npm install
cp .env.example .env
npm run dev
```

Run checks before deployment:

```sh
npm run lint
npm run build
npm test
```

## Admin inbox

Contact form messages are stored in the `public.contact_messages` table. Anyone may submit a message, while only authenticated accounts with a `public.user_roles` row for `role = 'admin'` can read or manage it.

Apply Supabase migrations before using the inbox. Create an admin account first, then grant it the admin role through the existing Users screen or SQL with the same `user_roles` table.
