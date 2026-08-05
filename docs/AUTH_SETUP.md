# Supabase Auth setup (Storage + Auth plan)

Project: `taybjexihsesbgajrtux`

## Done in dashboard
- **Site URL** set to `http://localhost:3000`
- **Redirect URL** added: `http://localhost:3000/auth/callback`
- **Email** provider enabled
- **MFA TOTP** enabled
- Migration `004_storage_vault.sql` applied (`vault_items` + `vault` bucket)

## You still need: Google OAuth credentials
**Authentication → Providers → Google**
1. Enable Google
2. Create OAuth credentials in [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
3. Authorized redirect URI (from Supabase Google panel):  
   `https://taybjexihsesbgajrtux.supabase.co/auth/v1/callback`
4. Paste Client ID + Client Secret → Save

Optional later: add production Site URL + `https://your-domain/auth/callback`

## Test checklist
1. Password login
2. Continue with Google (after credentials)
3. Email code login
4. Security → Set up authenticator → sign out → sign in → MFA code
5. Storage → passwords / documents / other
