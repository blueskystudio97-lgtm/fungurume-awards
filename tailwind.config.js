/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Or prestige et anthracite de la charte graphique
        yellow: { 400: '#E6C65C', 500: '#D4AF37', 600: '#B4941F' },
        amber: { 600: '#AA8218' },
        zinc: { 900: '#121216', 950: '#09090B' },
      },
      fontFamily: {
        display: ['Cinzel', 'serif'],
        sans: ['Plus Jakarta Sans', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
