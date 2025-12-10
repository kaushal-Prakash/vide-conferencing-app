/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  reactCompiler: true,
  allowedDevOrigins: [
    "http://192.168.29.59:3000",   // your LAN IP + port
    "http://localhost:3000"        // always allow localhost
  ]
};

export default nextConfig;
