import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The front end calls relative /api paths only. In dev and in `vite preview`, /api goes to the mock
// (and, in PA#4, to the Express server): both listen on port 3001.
const proxy = { '/api': { target: 'http://localhost:3001', changeOrigin: true } };

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
});
