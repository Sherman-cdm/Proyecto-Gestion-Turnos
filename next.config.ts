import type { NextConfig } from "next";

/**
 * Configuración base de Next.js (App Router).
 * Mantener aquí únicamente configuración de framework, imágenes y headers.
 * Toda lógica de negocio vive en `src/modules/`.
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
