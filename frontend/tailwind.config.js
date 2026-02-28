/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // GlobalWatch dark theme
        dark: {
          900: '#0B0B0F',
          800: '#121218',
          700: '#1A1A22',
          600: '#22222C',
        },
        // Accent colors
        accent: {
          orange: '#FF6A00',
          amber: '#FFA500',
          cyan: '#00C6FF',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
