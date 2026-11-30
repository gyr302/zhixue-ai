import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/zhixue-ai/',
  resolve: {
    dedupe: ['react', 'react-dom', 'lucide-react', 'react-markdown'],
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
