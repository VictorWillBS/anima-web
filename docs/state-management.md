# State Management

## Stores

| Store | File | What it holds |
|---|---|---|
| Auth | `stores/auth.store.ts` | Current professional profile (name, email, type) |
| Subscription | `stores/subscription.store.ts` | Current plan, tier, feature list from `/api/me/permissions` |

## When to use Pinia vs. composables

**Pinia store:** cross-component state that persists during navigation.
Example: current professional's name shown in the navbar.

**Composable:** data scoped to a page or component lifecycle.
Example: the patient list on `/patients` — loaded on mount, discarded on navigate away.

## Hydration

On app mount (or first SSR render), call `auth.store.fetchProfile()` and
`subscription.store.fetchPermissions()`. These set the base state for the session.

If either returns 401, `auth.global.ts` middleware redirects to `/login`.

## Resetting state on logout

On logout:
1. Call `POST /api/auth/logout` (clears the cookie server-side).
2. Call `auth.store.$reset()` and `subscription.store.$reset()`.
3. Navigate to `/login`.
