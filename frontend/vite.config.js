import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `npm run build` écrit directement dans les ressources de Spring Boot.
export default defineConfig({
  plugins: [react()],
  build: { outDir: '../src/main/resources/static', emptyOutDir: true },
  server: {
    port: 5173,
    host: true,
    // `npm run dev` : le serveur Spring (port 8080) doit tourner en parallèle
    proxy: { '/jeu': { target: 'ws://localhost:8080', ws: true } },
  },
});
