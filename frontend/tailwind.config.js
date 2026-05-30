/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f4f6fe',
          100: '#ecf0fe',
          200: '#dce3fe',
          300: '#c0cffd',
          400: '#9cb1fb',
          500: '#758cf8',
          600: '#5266f2',
          700: '#3e4ee0',
          800: '#3441b8',
          900: '#2e3993',
          950: '#1c2157',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
