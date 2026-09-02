export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        vigna: {
          dark: '#00151F',
          nav: '#0D1B2A',
          cyan: '#0097CE',
          pastel: '#A2D2FF',
          text: '#FFFFFF',
          subtext: '#94A3B8'
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Montserrat', 'sans-serif'],
      },
      borderRadius: {
        'squircle': '2rem',
        'squircle-lg': '3rem',
      },
      animation: {
        'fade-in-down': 'fadeInDown 0.5s ease-out',
        'float-slow': 'float 6s ease-in-out infinite',
        'fade-slide-up': 'fadeSlideUp 0.6s ease-out both',
        'pulse-soft': 'pulseSoft 2.4s ease-in-out infinite',
        'draw-line': 'drawLine 1.2s ease-out both',
      },
      keyframes: {
        fadeInDown: {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        fadeSlideUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.4' },
        },
        drawLine: {
          '0%': { width: '0%' },
          '100%': { width: 'var(--line-w, 100%)' },
        },
      }
    },
  },
  plugins: [],
}
