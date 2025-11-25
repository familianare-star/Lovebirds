import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        heading: ['"Playfair Display"', 'serif'],
        body: ['Inter', 'sans-serif'],
      },
      colors: {
        rose: {
          50: '#fff1f5',
          100: '#ffe4eb',
          500: '#f472b6',
          600: '#db2777',
          700: '#be185d',
        },
        brand: {
          primary: '#f06595',
          secondary: '#f59f00',
          dark: '#0f172a',
          muted: '#f8f9fa',
        },
      },
      backgroundImage: {
        'romance-gradient': 'linear-gradient(135deg, #ffe4eb 0%, #fceed1 100%)',
      },
      boxShadow: {
        glow: '0 10px 40px rgba(240,101,149,0.2)',
      },
      animation: {
        fadeIn: 'fadeIn 300ms ease-in forwards',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: 0, transform: 'translateY(6px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
