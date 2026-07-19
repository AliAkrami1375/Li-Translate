export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  devtools: { enabled: false },
  modules: ['@nuxtjs/tailwindcss'],
  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    openrouterApiKey: process.env.OPENROUTER_API_KEY || '',
    transcriptionModel: process.env.TRANSCRIPTION_MODEL || 'openai/whisper-1',
    translationModel: process.env.TRANSLATION_MODEL || 'anthropic/claude-sonnet-5',
    openrouterBaseUrl: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
    appReferer: process.env.APP_REFERER || 'http://localhost:3000',
    appTitle: process.env.APP_TITLE || 'Li Translate',
    public: {
      maxFileSizeGb: Number(process.env.MAX_FILE_SIZE_GB || 10),
      chunkSeconds: Number(process.env.CHUNK_SECONDS || 480)
    }
  },

  nitro: {
    experimental: { openAPI: false }
  },

  vite: {
    optimizeDeps: { exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'] },
    worker: { format: 'es' },
    server: {
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'credentialless'
      }
    }
  },

  routeRules: {
    '/**': {
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'credentialless'
      }
    }
  },

  app: {
    head: {
      title: 'Li Translate',
      htmlAttrs: { lang: 'en' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' }
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap'
        }
      ]
    }
  }
})
