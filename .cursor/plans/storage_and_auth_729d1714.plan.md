---
name: Storage and Auth
overview: Add a toolbar Storage section (passwords, documents, notes) protected by login + RLS only, and upgrade auth to keep email/password while adding Google OAuth, email OTP login, and TOTP 2FA.
todos:
  - id: vault-schema
    content: Add vault_items + vault storage bucket migration with RLS
    status: completed
  - id: storage-ui
    content: Toolbar Storage link + /storage page (passwords, documents, other)
    status: completed
  - id: auth-google-otp
    content: "Login/signup: Google OAuth + email OTP alongside password"
    status: completed
  - id: auth-mfa
    content: TOTP enroll/manage + MFA challenge gate after login
    status: completed
  - id: supabase-dashboard
    content: Enable Google provider, email OTP, redirect URLs, MFA in Supabase dashboard
    status: completed
isProject: false
---

# Storage + Auth (1A / 2B)

## Decisions locked
- **Auth:** Keep email/password; add **Google OAuth**, **email OTP** login, and **authenticator 2FA** (Supabase TOTP / AAL2).
- **Storage security:** No vault PIN. Items are private via Supabase **RLS** + signed URLs; password fields use show/hide in the UI.

## Storage

### Product
- New nav link **Storage** next to Today / History in [`app/(app)/layout.tsx`](app/(app)/layout.tsx).
- Route: `/storage` with tabs inside one sheet (same visual language as day view): **Passwords · Documents · Other**.
- **Passwords:** title, username/email, password (reveal toggle + copy), optional URL/notes.
- **Documents:** upload PDF/DOC/images/etc. to a private bucket; list with download + delete.
- **Other:** freeform secure notes (title + body) for anything else.

### Schema (`supabase/migrations/004_storage_vault.sql`)
- `vault_items` table:
  - `id`, `user_id`, `kind` (`password` | `document` | `note`)
  - `title`, `username`, `password`, `url`, `body` (nullable as needed)
  - `storage_path` (documents only)
  - `created_at`, `updated_at`
  - RLS: select/insert/update/delete own rows only
- Private Storage bucket `vault` (path `{user_id}/...`), same pattern as existing `media` policies in [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql).

### UI
- [`app/(app)/storage/page.tsx`](app/(app)/storage/page.tsx) + client panels (`components/storage-*.tsx`).
- Match current dense centered sheet / Inter / gold accent patterns from day UI.
- Document upload via Supabase client; download via short-lived signed URL.

```mermaid
flowchart LR
  nav[Toolbar Storage] --> page["/storage"]
  page --> tabs[Passwords Documents Other]
  tabs --> db[(vault_items RLS)]
  tabs --> bucket[(vault bucket)]
```

## Authentication

### Login / signup UX
- Update [`app/(auth)/login/page.tsx`](app/(auth)/login/page.tsx) and signup:
  - Email + password (existing)
  - **Continue with Google** → `signInWithOAuth({ provider: 'google' })` → existing [`app/auth/callback/route.ts`](app/auth/callback/route.ts)
  - **Email code** tab/flow: `signInWithOtp({ email })` then `verifyOtp({ email, token, type: 'email' })`
- Keep callback route; ensure `redirectTo` matches app origin.

### 2FA (TOTP)
- New **Security** settings page e.g. `/settings/security` (link from header or Storage adjacent “Account”).
- Enroll: `supabase.auth.mfa.enroll({ factorType: 'totp' })` → show QR + secret → `challenge` + `verify`.
- Unenroll / list factors for management.
- After password/Google/OTP login, if `aal` is `aal1` and a verified TOTP factor exists, redirect to `/auth/mfa` to enter code (`mfa.challenge` + `mfa.verify`) before entering the app.
- Middleware / server layout: if MFA required and not satisfied, block app routes.

### Supabase dashboard (manual — required)
You will need to enable in the Supabase project (we can’t fully automate OAuth secrets):
1. **Authentication → Providers → Google** (Client ID / Secret)
2. **Authentication → Providers → Email** — enable OTP / magic link as needed for email codes
3. Confirm **Site URL** + redirect URLs include `http://localhost:3000/auth/callback` (and prod URL later)
4. MFA: enable TOTP in Auth settings if not already on

### App wiring
- Extend [`middleware.ts`](middleware.ts) / server helpers to detect MFA challenge need via `getAuthenticatorAssuranceLevel()` (or session AAL).
- Types in [`lib/types.ts`](lib/types.ts) for `VaultItem`.

## Out of scope (for this pass)
- Phone SMS OTP
- Client-side vault encryption / master PIN
- Sharing vault items
- Forcing 2FA for every user (enrollment optional; challenge required only if enrolled)

## Implementation order
1. Migration + Storage UI (nav + three tabs)
2. Google OAuth + email OTP on login/signup
3. MFA enroll page + post-login MFA challenge gate
4. Dashboard checklist + smoke test flows
