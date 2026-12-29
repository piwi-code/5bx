/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Dark blue surfaces; the accent is Tailwind's built-in orange.
      colors: {
        navy: {
          950: '#071329',
          900: '#0c1d3d',
          800: '#152c57',
          700: '#234278',
          400: '#8ba6d3',
          200: '#c9d7ee',
        },
      },
    },
  },
  plugins: [],
};
