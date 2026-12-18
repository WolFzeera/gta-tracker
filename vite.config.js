import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { profileImportPlugin } from './server/profileImportPlugin.js';

export default defineConfig({
  base: './',
  plugins: [react(), profileImportPlugin()]
});
