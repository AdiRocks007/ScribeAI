/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['@prisma/client'],
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }
    
    // Ensure zod is resolved correctly for Better Auth
    config.resolve.alias = {
      ...config.resolve.alias,
      zod: require.resolve('zod'),
    };
    
    return config;
  },
};

module.exports = nextConfig;
