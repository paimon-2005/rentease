/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FFF8F3',
        peach: '#FFCBB0',
        blush: '#F9D5DC',
        coral: {
          DEFAULT: '#B4534A',
          dark: '#98433B',
          light: '#D98A80',
        },
        ink: {
          DEFAULT: '#3D2C2A',
          soft: '#6F5D5A',
          light: '#9B8A86',
        },
        sand: '#F7E9DF',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 18px 45px -22px rgba(61, 44, 42, 0.25)',
        card: '0 10px 30px -18px rgba(61, 44, 42, 0.22)',
        lift: '0 26px 55px -24px rgba(180, 83, 74, 0.35)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'soft-pulse': {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '0.9' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s ease-out both',
        'fade-in': 'fade-in 0.35s ease-out both',
        'soft-pulse': 'soft-pulse 2.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
