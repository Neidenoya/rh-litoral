import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build enxuto para container (usado pelo Dockerfile).
  output: "standalone",
  eslint: {
    // O lint é executado separadamente no CI (npm run lint); não bloquear o build.
    ignoreDuringBuilds: false,
  },
  experimental: {
    // Pacotes que devem rodar apenas no servidor (não empacotar no bundle).
    serverActions: {
      bodySizeLimit: "10mb", // uploads de documentos
    },
  },
};

export default nextConfig;
