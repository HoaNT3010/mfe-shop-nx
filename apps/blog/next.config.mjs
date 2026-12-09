// Blog zone: a separate Next.js app, owned by the Content team, serving /blog.
// assetPrefix keeps its JS and CSS under /blog-static so they never clash
// with the shop's assets on the same domain.

/** @type {import('next').NextConfig} */
const nextConfig = {
  assetPrefix: '/blog-static',
};

export default nextConfig;
