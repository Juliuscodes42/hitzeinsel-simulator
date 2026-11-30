import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' sorgt dafür, dass die App auch in einem Unterordner
// (GitHub Pages: /<repo-name>/) alle Dateien findet.
// Zwei Seiten: die Klima-Zukunft-App (Startseite) und die frühere
// Hitzeinsel-App (stadtplanung.html).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        stadtplanung: resolve(import.meta.dirname, 'stadtplanung.html'),
      },
    },
  },
})
