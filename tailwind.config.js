/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  // Stops buttons staying highlighted after a tap on touch screens.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      // Very dark blue surfaces with a gold accent.
      colors: {
        navy: {
          950: '#040f2b',
          900: '#0a1b42',
          800: '#152d61',
          700: '#264684',
          400: '#8ba6d3',
          200: '#c9d7ee',
        },
        gold: {
          400: '#f0c75e',
          500: '#dfa92b',
        },
      },
    },
  },
  plugins: [],
};
