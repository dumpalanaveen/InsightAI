/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4ff",
          100: "#dbe6ff",
          400: "#5b8def",
          500: "#3366ff",
          600: "#254edb",
          700: "#1c3ba8",
          900: "#101d40",
        },
      },
    },
  },
  plugins: [],
}
