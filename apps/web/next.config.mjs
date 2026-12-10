// Main zone: owns the public domain (localhost:4000) and routes each path
// to the app that owns it.
//   /blog/*  -> blog zone (Next.js, :4001)
//   anything else -> the shop shell (Module Federation host, :3000)
const BLOG_URL = process.env.BLOG_URL || 'http://localhost:4001';
const SHOP_URL = process.env.SHOP_URL || 'http://localhost:3000';
const SSI_URL = process.env.SSI_URL || 'http://localhost:3005';

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return {
      afterFiles: [
        { source: '/blog', destination: `${BLOG_URL}/blog` },
        { source: '/blog/:path+', destination: `${BLOG_URL}/blog/:path+` },
        { source: '/blog-static/:path+', destination: `${BLOG_URL}/blog-static/:path+` },
        // /stores is composed on the server with SSI (apps/ssi + apps/fragments).
        { source: '/stores', destination: `${SSI_URL}/stores` },
      ],
      // Everything this app has no page for goes to the shop.
      fallback: [{ source: '/:path*', destination: `${SHOP_URL}/:path*` }],
    };
  },
};

export default nextConfig;
