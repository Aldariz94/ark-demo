/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f1f5fa',
          100: '#dde6f1',
          200: '#bccde3',
          300: '#8eaacd',
          400: '#5f83b3',
          500: '#3f6598',
          600: '#2f4f7d',
          700: '#263f65',
          800: '#1d3150',
          900: '#152339',
          950: '#0d1626',
        },
        gold: {
          100: '#f8f0dc',
          300: '#e5cf93',
          500: '#c9a24a',
          600: '#a9832f',
          700: '#856524',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      // Tamaños pensados para lectura cómoda (usuarios de todas las edades)
      fontSize: {
        xs: ['0.8125rem', { lineHeight: '1.15rem' }], // 13px (antes 12px)
        sm: ['0.9375rem', { lineHeight: '1.4rem' }], // 15px (antes 14px)
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.06)',
      },
    },
  },
  plugins: [],
};
