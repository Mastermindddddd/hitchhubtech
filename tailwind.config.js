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
        paper: '#F2EEE4',
        paper2: '#E6E0D0',
        ink: '#0F0F0D',
        lime: '#D4FF3A',
        flame: '#FF5A2B',
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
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
