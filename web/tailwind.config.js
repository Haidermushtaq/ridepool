/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        app: '#0F0F1A',
        surface: '#1A1A2E',
        purple: {
          DEFAULT: '#6C63FF',
          dim: '#4a44b5',
        },
        teal: {
          DEFAULT: '#00D4AA',
          dim: '#009e7f',
        },
        danger: '#FF6B6B',
        muted: '#8888AA',
      },
      fontFamily: {
        space: ['"Space Grotesk"', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 15px rgba(108,99,255,0.25)',
        'glow-teal': '0 0 15px rgba(0,212,170,0.25)',
        'glow-lg': '0 0 30px rgba(108,99,255,0.35)',
      },
    },
  },
  plugins: [],
}
