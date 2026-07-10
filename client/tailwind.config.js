/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#2196F3',
        secondary: '#FF9800',
        success: '#4CAF50',
        danger: '#F44336',
        warning: '#FFC107',
        info: '#00BCD4',
      },
      backdropBlur: {
        sm: '4px',
        md: '12px',
        lg: '16px',
      }
    },
  },
  plugins: [],
}
