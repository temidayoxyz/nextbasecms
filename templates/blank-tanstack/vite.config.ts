import { withNextbase } from '@nextbasecms/tanstack-start'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import rsc from '@vitejs/plugin-rsc'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig(
  withNextbase(
    ({ pluginOptions }) => ({
      plugins: [
        rsc(pluginOptions.rsc),
        tanstackStart(pluginOptions.tanstackStart),
        viteReact(pluginOptions.react),
      ],
      resolve: {
        alias: {
          '@/': `${path.resolve(__dirname, 'src')}/`,
        },
      },
      server: {
        port: 3000,
        warmup: {
          clientFiles: [
            './src/app/__root.tsx',
            './src/app/_nextbase.tsx',
            './src/app/_nextbase/admin.index.tsx',
            './src/app/_nextbase/admin.$.tsx',
          ],
        },
      },
    }),
    { nextbaseConfigPath: path.resolve(__dirname, 'src', 'nextbase.config.ts') },
  ),
)
