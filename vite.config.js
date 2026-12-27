import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function keepProgress() {
  let outDir
  return {
    name: 'keep-progress',
    apply: 'build',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir)
    },
    closeBundle() {
      for (const file of readdirSync(outDir, { recursive: true })) {
        if (!file.endsWith('.html') || file === 'keep-progress-frame.html') continue
        const path = join(outDir, file)
        const html = readFileSync(path, 'utf8')
        writeFileSync(path, html.replace(/<head[^>]*>/i, '$&<script src="/keep-progress.js"></script>'))
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), keepProgress()],
})
