# CLAUDE.md — anima-web (Nuxt 3 Frontend)

This repo is the Nuxt 3 SSR frontend for Anima. Full project context (business rules,
compliance requirements, data model, and architecture decisions) is in `../Claude.md`.
This file covers frontend-specific conventions only.

---

## Stack

| Layer | Choice |
|---|---|
| Framework | Nuxt 3 (SSR mode) |
| Language | TypeScript strict |
| UI library | Nuxt UI v3 (Tailwind + Reka UI) |
| State | Pinia |
| HTTP client | `$fetch` native (via composable) |
| Forms | Vee-Validate + Zod (schemas from `packages/shared`) |
| i18n | `@nuxtjs/i18n` (pt-BR default) |

---

## Non-negotiable rules

1. **Frontend never decides authorization.** Tier/feature checks are visual hints only.
   The backend is the only source of truth. Never skip an API call based on local state.
2. **All code in English.** UI strings go through `i18n/pt-BR.json`. No hardcoded
   Portuguese strings in `.vue` or `.ts` files.
3. **Strictly semantic naming.** No generic names (`data`, `info`, `helper`, `wrapper`).
4. **No `$fetch` in pages.** All HTTP calls go through composables (`composables/use*.ts`)
   or Pinia stores.
5. **No types defined locally that belong in `shared/`.** Cross-app types live in
   `packages/shared/src/` and are imported, never duplicated.
6. **Patient identifiers never appear in URLs.** Use opaque UUIDs only. Never put a
   patient's name or CPF in a route param or query string.

---

## Layer responsibilities

| Layer | Files | Rule |
|---|---|---|
| Pages | `pages/**/*.vue` | Call composables/stores. No direct `$fetch`. |
| Composables | `composables/use*.ts` | Encapsulate HTTP calls, return typed data. |
| Stores | `stores/*.store.ts` | Global state (session, current professional, subscription). |
| Components | `components/**/*.vue` | Presentational, receive props, emit events. |
| Middleware | `middleware/*.ts` | Redirect logic only (auth guard, feature gate). Never authorization logic. |
| Plugins | `plugins/*.ts` | Configure `$fetch`, Sentry, i18n, etc. |

---

## Directory structure

```
apps/web/
├── pages/
│   ├── index.vue
│   ├── login.vue
│   ├── dashboard.vue
│   ├── patients/
│   │   ├── index.vue
│   │   └── [id].vue
│   ├── appointments/
│   │   ├── index.vue
│   │   └── [id].vue
│   ├── financial/
│   │   └── index.vue
│   └── account/
│       ├── plan.vue
│       ├── referrals.vue
│       └── contribution.vue   ← beta voluntary contribution settings
├── components/
│   ├── AppointmentCard.vue
│   ├── PatientForm.vue
│   └── ...
├── composables/
│   ├── useAuth.ts
│   ├── useCurrentProfessional.ts
│   ├── usePatients.ts
│   ├── useAppointments.ts
│   ├── useFeatureFlag.ts
│   └── useVoluntaryContribution.ts   ← reads/updates contribution preferences
├── stores/
│   ├── auth.store.ts
│   └── subscription.store.ts
├── middleware/
│   ├── auth.global.ts
│   └── feature-gate.ts
├── plugins/
│   ├── api-client.ts
│   └── sentry.client.ts
├── i18n/
│   └── pt-BR.json
├── public/
└── nuxt.config.ts
```

---

## Auth flow

1. User submits login form → `useAuth().login()` composable → `POST /api/auth/login`.
2. Backend sets `httpOnly` cookie. No token stored in JS state.
3. Nuxt SSR automatically sends the cookie on every server-side `$fetch`.
4. `auth.global.ts` middleware checks `/api/me` — if 401, redirect to `/login`.
5. On logout, call `POST /api/auth/logout` to clear the cookie server-side.

Never store the JWT in localStorage or a Pinia store — the cookie is the auth mechanism.

---

## i18n

- Default locale: `pt-BR`.
- All user-facing strings are in `i18n/pt-BR.json`.
- Keys follow `section.subsection.key` pattern: `patients.form.fullName`.
- Never use hardcoded strings in templates. Always use `$t('key')`.

---

## Feature flags (UI hints)

The subscription store exposes a `hasFeature(key: string): boolean` getter that reads
from `GET /api/me/permissions`. Use it to show/hide UI elements:

```vue
<UButton v-if="subscriptionStore.hasFeature('prontuario.access')" ...>
  Prontuário
</UButton>
```

The backend will still reject unauthorized requests regardless of what the UI shows.
Never use feature flags as a security gate — only as UX polish.

---

## Beta voluntary contribution (account/contribution.vue)

During the beta, PSIs can optionally configure two independent contribution settings:

| Setting | Storage | API field |
|---|---|---|
| Mediation fee per transaction | `professional_preferences.voluntary_mediation_fee_percent` | `PATCH /api/me/preferences` |
| Monthly platform subscription | `subscriptions.voluntary_monthly_amount_cents` | `PATCH /api/me/subscription/voluntary-amount` |

### `useVoluntaryContribution.ts`

This composable owns all reads and writes for both contribution settings. Pages and
components never call the contribution API directly.

```typescript
const { mediationFeePercent, monthlyAmountCents, update } = useVoluntaryContribution()
```

### Subscription store additions

`subscription.store.ts` must expose the current voluntary values so components can read
them without a separate fetch:

```typescript
store.voluntaryMediationFeePercent   // number, 0 = no contribution
store.voluntaryMonthlyAmountCents    // number, 0 = no contribution
```

### UI rules for the contribution screen

- Both fields default to 0 / R$ 0 — PSI must actively opt in.
- Display the current values and allow inline editing (no separate edit mode required).
- Never suggest or imply a "correct" value from the UI — show what the PSI currently has set.
- The backend accepts any non-negative value; the UI must not enforce a ceiling (open question §9 of `../Claude.md`).
- Contribution settings are **not** tied to tier or feature flags — always visible to beta PSIs.
- Saving either field calls the backend; only update local store state after a successful response.

### What NOT to do on the contribution screen

- ❌ Never hardcode contribution percentages or amounts in the UI — read from the store.
- ❌ Never block save if the value is 0 — zero is a valid, intentional choice.
- ❌ Never show contribution settings outside the beta context without a backend check confirming the PSI is on a beta subscription.

---

## Nuxt UI v3 conventions

- Use `UButton`, `UInput`, `UModal`, `UCard`, `UTable`, `UBadge`, `UAlert` from Nuxt UI.
- Override styles via Tailwind classes or `app.config.ts` theming — never with raw CSS
  unless absolutely unavoidable.
- Forms: always use `vee-validate` `Form`/`Field` components with Zod schemas from
  `packages/shared`.

---

## What NOT to do

- ❌ Never call `$fetch` directly in a `<script setup>` in a page.
- ❌ Never duplicate type definitions that exist in `packages/shared`.
- ❌ Never hardcode a UI string in Portuguese — use i18n.
- ❌ Never treat frontend feature flags as a security boundary.
- ❌ Never put patient PII in route params, query strings, or component props beyond UUIDs.
- ❌ Never store the JWT or session token in localStorage or a JS variable.
- ❌ Never redirect based on subscription tier without a backend check — middleware is
  only for UX, the API will enforce the actual gate.
- ❌ Never optimistically update contribution values in the store before the backend
  confirms the save — wait for the successful response, then update.
- ❌ Never show the contribution screen to non-beta PSIs without a backend confirmation
  that the feature is available for their subscription status.
