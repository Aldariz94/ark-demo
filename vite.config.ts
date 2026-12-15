import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// base './' permite abrir el build desde cualquier carpeta.
// Modo "offline": genera un único index.html autocontenido que se abre con doble clic.
export default defineConfig(({ mode }) => ({
  plugins: mode === 'offline' ? [react(), viteSingleFile()] : [react()],
  base: './',
  build: mode === 'offline' ? { outDir: 'dist-local', copyPublicDir: false } : undefined,
}));
