# Authentication Flow

## Login

1. User fills email + password on `/login`.
2. Page calls `useAuth().login({ email, password })`.
3. Composable sends `POST /api/auth/login`.
4. Backend validates credentials, sets `httpOnly SameSite=Strict` cookie.
5. Composable fetches `GET /api/me` to populate `auth.store`.
6. Navigate to `/dashboard`.

## Session persistence

The JWT lives in a `httpOnly` cookie — invisible to JavaScript.
Nuxt SSR sends it automatically on every `useFetch`/`useAsyncData` call server-side.
Client-side `$fetch` sends it via `credentials: 'include'`.

No token is stored in Pinia, localStorage, or a component variable.

## Auth guard

`middleware/auth.global.ts` runs on every navigation:

```typescript
export default defineNuxtRouteMiddleware(async (to) => {
  if (to.path === '/login') return
  const authStore = useAuthStore()
  if (!authStore.isAuthenticated) {
    try {
      await authStore.fetchProfile()
    } catch {
      return navigateTo('/login')
    }
  }
})
```

## Logout

```typescript
async function logout() {
  await $api('/api/auth/logout', { method: 'POST' })
  authStore.$reset()
  subscriptionStore.$reset()
  await navigateTo('/login')
}
```

## Token refresh

The backend issues short-lived access tokens (15 min) and long-lived refresh
tokens (7 days), both as `httpOnly` cookies. The API transparently refreshes
the access token when it receives a valid refresh token on a 401 response.
The frontend only needs to handle a hard 401 (refresh also expired) by
redirecting to login.
