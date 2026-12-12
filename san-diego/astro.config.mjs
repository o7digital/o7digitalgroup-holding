import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { oliviaPreview } from './olivia-preview.mjs';

export default defineConfig({
  site: 'https://www.o7digitalgroup.com',
  output: 'static',
  integrations: [react()],
  vite: { plugins: [oliviaPreview()] },
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false }
});
