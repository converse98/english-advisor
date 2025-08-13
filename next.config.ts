import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: {
    appIsrStatus: false, // si usas App Router
    buildActivity: false, // quita el indicador de build
  },
};

export default nextConfig;
