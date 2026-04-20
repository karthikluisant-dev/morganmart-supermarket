/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f2faf0',
          100: '#dff4d9',
          200: '#bfe8b3',
          300: '#93d682',
          400: '#5fba4a',
          500: '#3d9e2a',
          600: '#2d7e1f',
          700: '#24631a',
          800: '#1f4f18',
          900: '#1a4116'
        },
        accent: '#f59e0b'
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
