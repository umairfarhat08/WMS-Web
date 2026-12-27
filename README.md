# Nabmaya.co WMS

Next.js app with Google sign-in and Supabase. Local run: `npm install`, then `npm run dev`.

## Live site

The temporary address is https://wms-web-alpha.vercel.app. The current live copy is still the old static demo until this app is redeployed.

Set these in Vercel project settings for Production, and in `.env.local` for local development:

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

Do not put the database password, Google client secret, or service role key in the browser, Vercel, or Git.

After the first live deploy of this app, add these URLs in Supabase Authentication:

- Site URL: `https://wms-web-alpha.vercel.app`
- Redirect URL: `https://wms-web-alpha.vercel.app/auth/callback`

Commercial use of the live site needs the Vercel Pro plan. The current hosting choice is Vercel Hobby and Supabase Free.

## Backups

Supabase Free does not keep daily backups. Keep a weekly copy of the database off this computer.

From this folder, after `npx supabase login` and `npx supabase link --project-ref <project-ref>`:

```
npm run backup
```

That writes `backups/<date>/schema.sql` and `backups/<date>/data.sql`. The folder stays out of Git. Copy it somewhere else after each run.

When the Supabase project is on the Pro plan, daily backups appear under Database, Backups. Point-in-time recovery is a paid add-on.
