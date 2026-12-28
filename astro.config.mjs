import {defineConfig} from 'astro/config';
export default defineConfig({
  site: 'https://frazzadon.github.io',
  base: process.argv.includes('dev') ? '/' : '/personal-site/',
  devToolbar: { enabled: false },
});
