export default defineNuxtConfig({
  ssr: true,

  modules: [
    '@nuxt/ui',
    '@pinia/nuxt',
    '@nuxtjs/i18n',
  ],

  i18n: {
    defaultLocale: 'pt-BR',
    locales: [{ code: 'pt-BR', file: 'pt-BR.json' }],
    langDir: 'i18n/',
    strategy: 'no_prefix',
  },

  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE ?? 'http://localhost:3001',
      sentryDsn: process.env.NUXT_PUBLIC_SENTRY_DSN ?? '',
    },
  },

  typescript: {
    strict: true,
    typeCheck: true,
  },

  devtools: { enabled: process.env.NODE_ENV === 'development' },
})
