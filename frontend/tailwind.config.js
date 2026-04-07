/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: { 50:'#e8f4fd', 100:'#d6e4f0', 200:'#85b7eb', 500:'#2e75b6', 700:'#1a3a6b', 900:'#0c2040' },
      },
      fontFamily: { sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
