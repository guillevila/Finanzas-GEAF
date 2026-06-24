import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@finanzas-geaf/ui', '@finanzas-geaf/utils', '@finanzas-geaf/types', '@finanzas-geaf/financiero', '@finanzas-geaf/contabilidad', '@finanzas-geaf/presupuestos'],
};

export default nextConfig;
