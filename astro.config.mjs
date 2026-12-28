import {defineConfig} from 'astro/config';
export default defineConfig({
  site: 'https://frazzadon.github.io',
  redirects: { '/personal-site': '/' },
  devToolbar: { enabled: false },
});
