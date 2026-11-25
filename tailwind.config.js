const plugin = require('tailwindcss/plugin');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        cream: '#FFF4E0',
        ink: '#121212',
        pink: '#FF6FB5',
        lemon: '#FFE14D',
        lav: '#B9A6FF',
        mint: '#7CF2C1',
        orange: '#FF8A3D',
        sky: '#7CC8FF',
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        site: '85rem',
      },
    },
  },
  plugins: [
    // Tailwind 3's `hover:` is not gated for touch. These are.
    plugin(({ addVariant }) => {
      addVariant('hh', '@media (hover: hover) and (pointer: fine) { &:hover }');
      addVariant(
        'group-hh',
        '@media (hover: hover) and (pointer: fine) { :merge(.group):hover & }'
      );
    }),
  ],
};
