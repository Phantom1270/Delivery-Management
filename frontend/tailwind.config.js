/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#3b82f6', // blue-500
        secondary: '#1e293b', // slate-800
        background: '#f8fafc', // slate-50
        surface: '#ffffff',
        textMain: '#0f172a',
        textMuted: '#64748b'
      }
    },
  },
  plugins: [],
}
