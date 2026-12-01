/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath: '/rishi-portfolio',
  assetPrefix: '/rishi-portfolio/',
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
