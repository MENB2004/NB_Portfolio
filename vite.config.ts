import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { profile } from './src/data/portfolio.ts';
import { storyMeta } from './src/data/story.ts';
import { contactMiddleware } from './server/contact.mjs';
import { githubMiddleware } from './server/github.mjs';

export default defineConfig(({ mode }) => {
  const site = loadEnv(mode, '.', 'PORTFOLIO_').PORTFOLIO_SITE_URL || profile.siteUrl;
  const socialImage = site ? new URL('/social-card.jpg', site).href : '/social-card.jpg';
  const title = `${storyMeta.concept} · ${profile.name} — ${profile.subtitle}`;
  return {
    server: {
      watch: {
        ignored: ['**/scripts/voice-clone/.venv/**'],
      },
    },
    plugins: [react(), {
      name: 'portfolio',
      configureServer(server) { server.middlewares.use(contactMiddleware); server.middlewares.use(githubMiddleware); },
      configurePreviewServer(server) { server.middlewares.use(contactMiddleware); server.middlewares.use(githubMiddleware); },
      transformIndexHtml() {
        const properties = {
          'og:type': 'website',
          'og:title': title,
          'og:description': profile.introduction,
          'og:image': socialImage,
          'og:image:width': '1200',
          'og:image:height': '630',
          'og:image:alt': `${profile.name} — ${profile.subtitle}`,
          ...(site ? { 'og:url': site } : {}),
        };
        return [
          { tag: 'title', children: title },
          { tag: 'meta', attrs: { name: 'description', content: profile.introduction } },
          { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
          { tag: 'meta', attrs: { name: 'twitter:title', content: title } },
          { tag: 'meta', attrs: { name: 'twitter:description', content: profile.introduction } },
          { tag: 'meta', attrs: { name: 'twitter:image', content: socialImage } },
          ...Object.entries(properties).map(([property, content]) => ({ tag: 'meta', attrs: { property, content } })),
          ...(site ? [{ tag: 'link', attrs: { rel: 'canonical', href: site } }] : []),
        ];
      },
      generateBundle: { order: 'post', handler(_, bundle) {
        const page = bundle['index.html'];
        if (page?.type === 'asset' && typeof page.source === 'string') {
          this.emitFile({ type: 'asset', fileName: '404.html', source: page.source.replace('<head>', '<head><meta name="robots" content="noindex">').replace(/<title>.*?<\/title>/, '<title>Page not found · Portfolio</title>') });
        }
      } },
    }],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'motion-vendor',
                test: /[\\/]node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/,
              },
            ],
          },
        },
      },
    },
  };
});
