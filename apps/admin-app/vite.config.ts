import { createReactViteConfig } from '@repo/config/vite';

const { PORT, RAILWAY_PUBLIC_DOMAIN } = process.env;

export default createReactViteConfig({
  port: Number(PORT ?? 5174),
  // On Railway, accept traffic from outside the container on the public domain.
  overrides: RAILWAY_PUBLIC_DOMAIN
    ? { server: { host: '0.0.0.0', allowedHosts: [RAILWAY_PUBLIC_DOMAIN] } }
    : {},
});
