import type { Config } from 'tailwindcss';
import brandPreset from '@finanzas-geaf/config/tailwind-preset';

const config: Config = {
  presets: [brandPreset],
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
    '../../../packages/ui/src/**/*.{ts,tsx}',
  ],
};

export default config;
