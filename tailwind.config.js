/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './lib/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#409eff',
        success: '#67c23a',
        danger: '#f56c6c',
        warning: '#e6a23c',
      },
    },
  },
  plugins: [],
};
