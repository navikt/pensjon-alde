import { reactRouter } from '@react-router/dev/vite'
import { reactRouterDevTools } from 'react-router-devtools'
import { defineConfig } from 'vite'

const isStorybook = !!process.env.STORYBOOK

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  server: {
    port: 3001,
  },
  // Skann all klientkode ved oppstart, slik at Vite finner alle avhengigheter før første sidevisning.
  // Ellers oppdages de først når en rute lastes, og Vite optimaliserer på nytt og laster siden
  // på nytt midt i hydreringen ("optimized dependencies changed. reloading").
  optimizeDeps: {
    entries: [
      'app/**/*.{ts,tsx}',
      '!app/**/*.server.{ts,tsx}',
      '!app/**/*.{test,spec,stories,e2e,mock}.{ts,tsx}',
      '!app/mocks/**',
      '!app/test/**',
    ],
  },
  plugins: [...(!isStorybook ? [reactRouterDevTools(), reactRouter()] : [])],
})
