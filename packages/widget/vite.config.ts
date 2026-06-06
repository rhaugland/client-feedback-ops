import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'Isotropic',
      fileName: 'widget',
      formats: ['es', 'umd'],
    },
  },
  test: {
    environment: 'jsdom',
  },
});
