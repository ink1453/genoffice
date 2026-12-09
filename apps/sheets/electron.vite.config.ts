import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'

export default defineConfig({
  main: {
    // @genoffice/* workspace packages ship TS source (no build step, no
    // compiled entry point) — externalizing them makes Node's ESM loader try
    // to resolve their relative imports at runtime and fail. Bundle those;
    // externalize everything else (Electron, zod, node builtins).
    plugins: [
      {
        name: 'mac-pasteboard-helper',
        buildStart() {
          if (process.platform !== 'darwin') return
          mkdirSync('out/native', { recursive: true })
          execFileSync('clang', [
            '-arch', 'arm64', '-arch', 'x86_64', '-framework', 'AppKit',
            'native/mac-copy-png.m', '-o', 'out/native/mac-copy-png',
          ])
        },
      },
      externalizeDepsPlugin({
        exclude: [
          '@genoffice/ai-provider',
          '@genoffice/agent-core',
          '@genoffice/ai-search',
          '@genoffice/docx-engine',
          '@genoffice/file-parse',
          '@genoffice/electron-utils',
          '@genoffice/i18n',
          '@genoffice/pptx-render',
          '@genoffice/xlsx-gateway',
        ],
      }),
    ],
  },
  preload: {
    // Sandboxed preload scripts cannot require arbitrary npm packages at
    // runtime, so the drop-open bridge and the measurement-unit channels
    // must be bundled, not externalized.
    plugins: [externalizeDepsPlugin({ exclude: ['@genoffice/electron-utils', '@genoffice/ui'] })],
  },
  renderer: {
    plugins: [react()],
  },
})
