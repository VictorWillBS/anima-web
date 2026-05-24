# Frontend Architecture

## Request Flow

```
User action
  → Page (calls composable or store action)
  → Composable / Store (calls $fetch via api plugin)
  → API plugin (adds credentials, base URL)
  → anima-api backend
  → Response handled: data returned or error thrown
```

Never short-circuit this flow. Pages do not call `$fetch` directly.

## API Plugin

`plugins/api-client.ts` configures a `$api` helper using Nuxt's `$fetch`:

```typescript
const $api = $fetch.create({
  baseURL: config.public.apiBase,
  credentials: 'include',       // sends httpOnly cookie
  onResponseError({ response }) {
    if (response.status === 401) navigateTo('/login')
  },
})
```

All composables import this helper, never raw `$fetch`.

## Auth State

Auth state is NOT stored in Pinia (the JWT is in a cookie, invisible to JS).
The `auth.store.ts` only stores the current professional's profile data, fetched
once on mount and cleared on logout.

## SSR Considerations

- Nuxt SSR sends cookies automatically on server-side `useFetch`/`useAsyncData` calls.
- Composables that fetch user-specific data should use `useAsyncData` with a unique key.
- Never use `localStorage` for auth or session data.

## Subscription Store

`stores/subscription.store.ts` holds the result of `GET /api/me/permissions`:

```typescript
const subscriptionStore = useSubscriptionStore()
subscriptionStore.hasFeature('prontuario.access') // true/false
```

This is a UI hint only. The backend re-validates on every request.
