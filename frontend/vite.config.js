import { fileURLToPath } from 'node:url';
import { defineConfig, normalizePath } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';

export default defineConfig({
  base: '/zhixue-ai/',
  plugins: [
    viteStaticCopy({
      targets: ['cmaps', 'standard_fonts'].map((name) => ({
        src: normalizePath(fileURLToPath(new URL('./node_modules/pdfjs-dist/' + name, import.meta.url))),
        dest: 'pdfjs',
      })),
    }),
  ],
  resolve: {
    dedupe: ['react', 'react-dom', 'lucide-react', 'react-markdown', 'remark-gfm'],
  },
  worker: {
    format: 'es',
    plugins: () => [{
      name: 'preserve-pdf-worker-exports',
      options(options) {
        // PDF.js imports the same entry on the main thread when module workers are unavailable.
        return { ...options, preserveEntrySignatures: 'strict' };
      },
    }],
  },
  server: {
    fs: {
      allow: [
        fileURLToPath(new URL('.', import.meta.url)),
        fileURLToPath(new URL('../ZhixueAI.jsx', import.meta.url)),
      ],
    },
  },
});
