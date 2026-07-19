const siteUrl = process.env.SITE_URL || 'http://localhost:3000'
const siteName = 'LiTranslate'
const description =
  'LiTranslate is a self-hosted, AI-powered video subtitling and localization studio. Extract audio in the browser, transcribe with a Whisper-class model, translate into 100+ languages, fine-tune timing in a full editor, and export SRT, VTT, ASS, or TXT.'

export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  devtools: { enabled: false },
  modules: ['@nuxtjs/tailwindcss'],
  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    openrouterApiKey: process.env.OPENROUTER_API_KEY || '',
    transcriptionModel: process.env.TRANSCRIPTION_MODEL || 'openai/whisper-large-v3',
    translationModel: process.env.TRANSLATION_MODEL || 'deepseek/deepseek-chat',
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
      title: 'LiTranslate — AI Video Subtitles & Translation Studio',
      htmlAttrs: { lang: 'en' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: description },
        {
          name: 'keywords',
          content:
            'subtitle generator, AI subtitles, video translation, whisper transcription, srt editor, subtitle translator, self-hosted, open source, vtt, ass, subtitle localization, dubbing'
        },
        { name: 'author', content: siteName },
        { name: 'application-name', content: siteName },
        { name: 'robots', content: 'index, follow' },
        { name: 'theme-color', content: '#7c3aed' },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: siteName },
        { property: 'og:title', content: 'LiTranslate — AI Video Subtitles & Translation Studio' },
        { property: 'og:description', content: description },
        { property: 'og:url', content: siteUrl },
        { property: 'og:image', content: `${siteUrl}/og-image.png` },
        { property: 'og:image:width', content: '1500' },
        { property: 'og:image:height', content: '1000' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: 'LiTranslate — AI Video Subtitles & Translation Studio' },
        { name: 'twitter:description', content: description },
        { name: 'twitter:image', content: `${siteUrl}/og-image.png` }
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/favicon.png' },
        { rel: 'apple-touch-icon', href: '/favicon.png' },
        { rel: 'canonical', href: siteUrl },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap'
        }
      ],
      script: [
        {
          type: 'application/ld+json',
          innerHTML: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: siteName,
            applicationCategory: 'MultimediaApplication',
            operatingSystem: 'Web',
            description,
            url: siteUrl,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
          })
        }
      ]
    }
  }
})
