import { defineConfig } from 'vite';
import { oliviaPreview } from './olivia-preview.mjs';

export default defineConfig({
  appType: 'mpa',
  preview: { host: '127.0.0.1', port: 4321 },
  plugins: [oliviaPreview()],
});
