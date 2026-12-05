import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#071426',
          900: '#0B1F3A',
          800: '#122C4F',
          700: '#1E3A5F',
        },
        ocean: {
          600: '#155E95',
          500: '#1D74B8',
          100: '#E6F1FA',
          50: '#F2F8FD',
        },
        surface: {
          bg: '#F4F7FA',
          border: '#DCE4EE',
        },
      },
    },
  },
  plugins: [],
};

export default config;

