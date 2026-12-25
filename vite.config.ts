import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

function resolveSiteUrl(): string {
  const custom = (process.env.SITE_URL || process.env.VITE_SITE_URL)?.trim();
  if (custom) {
    return custom.startsWith('http') ? custom.replace(/\/$/, '') : `https://${custom}`;
  }
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return vercelProd.startsWith('http') ? vercelProd.replace(/\/$/, '') : `https://${vercelProd}`;
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return vercelUrl.startsWith('http') ? vercelUrl.replace(/\/$/, '') : `https://${vercelUrl}`;
  }
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && appUrl.startsWith('http') && !appUrl.includes('ais-dev-')) {
    return appUrl.replace(/\/$/, '');
  }
  return '';
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Injects the deployed HTTPS origin into OpenGraph, Twitter Card, and
      // canonical tags at build time so WhatsApp, Telegram, Discord, Slack,
      // and X/Twitter always fetch an absolute URL for /og-preview.jpg.
      {
        name: 'inject-social-meta-urls',
        transformIndexHtml(html: string): string {
          const siteUrl = resolveSiteUrl();
          return html.replaceAll('__SITE_URL__', siteUrl);
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }

          const siteUrl = resolveSiteUrl() || 'https://thecuteqrstamp.vercel.app';
          const today = new Date().toISOString().slice(0, 10);
          if (fs.existsSync(distDir)) {
            fs.writeFileSync(
              path.join(distDir, 'sitemap.xml'),
              `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${siteUrl}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`
            );
            fs.writeFileSync(
              path.join(distDir, 'robots.txt'),
              `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`
            );
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
