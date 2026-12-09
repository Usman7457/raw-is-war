/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        arena: {
          black: '#050507',
          obsidian: '#0B0B10',
          charcoal: '#12121A',
          steel: '#1C1C26',
          crimson: '#DC2626',
          blood: '#991B1B',
          scarlet: '#EF4444',
          gold: '#D4AF37',
          amber: '#F59E0B',
          champagne: '#FDE68A',
        },
      },
      fontFamily: {
        display: ['"Bebas Neue"', '"Oswald"', 'sans-serif'],
        heading: ['"Oswald"', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        crimson: '0 0 30px rgba(220, 38, 38, 0.3)',
        gold: '0 0 28px rgba(212, 175, 55, 0.28)',
        arena: '0 24px 60px rgba(0, 0, 0, 0.85)',
      },
      backgroundImage: {
        'arena-radial':
          'radial-gradient(ellipse at top, rgba(220, 38, 38, 0.16), transparent 55%), radial-gradient(ellipse at bottom right, rgba(212, 175, 55, 0.08), transparent 45%)',
      },
    },
  },
  plugins: [],
};
