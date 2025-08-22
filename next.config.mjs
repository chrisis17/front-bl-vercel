/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  allowedDevOrigins: [
    "0.0.0.0",
    "localhost",
    "127.0.0.1",
    "128.0.17.5", // Tu IP actual
    "128.0.16.240",
    "192.168.1.*", // Si estás en una red local (ajusta según tu red)
  ],
}

export default nextConfig
