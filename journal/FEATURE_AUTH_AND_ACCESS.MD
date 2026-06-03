# Feature: Authentication And Access Control

## What It Does

Handles user sign-up, login, session-based dashboard access, and protected routing.

## User-Facing Capabilities

- Email/password sign-up and login.
- Google sign-up and login.
- Password reset flow.
- Auth callback and confirmation routes.
- Redirects unauthenticated users to login.

## Implementation Highlights

- Supabase Auth is used for user identity and sessions.
- Email signup redirects to the dashboard when Supabase returns an active session, and shows the email verification state only when confirmation is actually required.
- Email login normalizes address casing and whitespace before authentication.
- Protected route enforcement is handled in `src/proxy.ts`.
- Public vs protected routes are explicitly defined.
- Auth pages include:
  - `/login`
  - `/signup`
  - `/forgot-password`
  - `/reset-password`
  - `/auth/callback`
  - `/auth/confirm`

## Notes

- Proxy matcher excludes static and framework internal assets.
- Redirect includes `redirect` query param to return users after login.
