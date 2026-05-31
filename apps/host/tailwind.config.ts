import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
    // Modules are workspace symlinks — Tailwind won't auto-discover them.
    // Restrict to */src/** to avoid scanning node_modules/ inside each module.
    '../modules/*/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: ({ colors }: { colors: Record<string, Record<string, string>> }) => ({
        zinc: { ...colors['zinc'], 800: '#2a2b38', 900: '#1e1f2a', 950: '#14141e' },
      }),
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
