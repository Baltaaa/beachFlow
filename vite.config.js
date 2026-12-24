import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { resolverFlags } from './src/lib/resolverFlags.js'

// VITE_RESERVAS_ONLINE y VITE_PAGO_ONLINE_MODO se resuelven acá, con
// CF_PAGES_BRANCH (la define Cloudflare Pages en cada build): main sale con
// las reservas online apagadas y los previews con el simulador, sin cargar
// nada a mano. Una variable cargada a mano gana. Ver src/lib/resolverFlags.js.
// (Este archivo corre en Node: acá sí se lee process.env; la app solo usa
// import.meta.env.VITE_*.)
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const flags = resolverFlags({
    reservasManual: env.VITE_RESERVAS_ONLINE,
    pagoManual: env.VITE_PAGO_ONLINE_MODO,
    rama: process.env.CF_PAGES_BRANCH,
  })

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': '/src',
      },
    },
    define: {
      'import.meta.env.VITE_RESERVAS_ONLINE': JSON.stringify(flags.reservas),
      'import.meta.env.VITE_PAGO_ONLINE_MODO': JSON.stringify(flags.pago),
    },
    build: {
      cssMinify: 'esbuild',
    },
  }
})
