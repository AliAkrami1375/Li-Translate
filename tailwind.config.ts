import type { Config } from 'tailwindcss'

export default <Partial<Config>>{
  content: [
    './components/**/*.{vue,js,ts}',
    './composables/**/*.{js,ts}',
    './pages/**/*.vue',
    './app.vue'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif']
      },
      colors: {
        base: {
          950: '#08080c',
          900: '#0c0c12',
          850: '#111119',
          800: '#16161f',
          700: '#1d1d28',
          600: '#262633'
        },
        brand: {
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9'
        }
      },
      boxShadow: {
        glow: '0 0 40px -12px rgba(124, 58, 237, 0.45)'
      }
    }
  },
  plugins: []
}
