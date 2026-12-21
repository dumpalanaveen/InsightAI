import forms from "@tailwindcss/forms";
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  plugins: [forms],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eff6ff",
          100: "#dcecff",
          300: "#aaccee",
          400: "#639bd6",
          500: "#115ac2",
          600: "#094fae",
          700: "#114984",
          900: "#0c304e",
        },
        success: "#107450",
        warning: "#975000",
      },
      borderRadius: {
        DEFAULT: "4px",
        md: "5px",
        lg: "6px",
        xl: "6px",
        "2xl": "6px",
      },
      spacing: {
        "gutter-xs": "4px",
        "gutter-sm": "8px",
        "gutter-md": "16px",
        "gutter-lg": "24px",
        "gutter-xl": "32px",
        section: "48px",
        "page-margin": "32px",
      },
      fontFamily: {
        display: ['"Instrument Sans Variable"', "sans-serif"],
        headline: ['"Instrument Sans Variable"', "sans-serif"],
        title: ['"Instrument Sans Variable"', "sans-serif"],
        body: ['"Instrument Sans Variable"', "sans-serif"],
        label: ['"Instrument Sans Variable"', "sans-serif"],
        mono: ['"Source Code Pro Variable"', "monospace"],
      },
      fontSize: {
        "display-lg": [
          "52px",
          { lineHeight: "58px", letterSpacing: "-0.02em", fontWeight: "500" },
        ],
        "display-lg-mobile": [
          "32px",
          { lineHeight: "38px", letterSpacing: "-0.015em", fontWeight: "500" },
        ],
        "headline-lg": [
          "36px",
          { lineHeight: "42px", letterSpacing: "-0.015em", fontWeight: "500" },
        ],
        "headline-lg-mobile": [
          "28px",
          { lineHeight: "34px", letterSpacing: "-0.01em", fontWeight: "500" },
        ],
        "headline-md": [
          "24px",
          { lineHeight: "30px", letterSpacing: "-0.01em", fontWeight: "500" },
        ],
        "headline-sm": [
          "18px",
          { lineHeight: "24px", letterSpacing: "-0.005em", fontWeight: "500" },
        ],
        "title-md": [
          "16px",
          { lineHeight: "22px", letterSpacing: "0px", fontWeight: "600" },
        ],
        "body-lg": [
          "16px",
          { lineHeight: "24px", letterSpacing: "0px", fontWeight: "400" },
        ],
        "body-md": [
          "14px",
          { lineHeight: "20px", letterSpacing: "0px", fontWeight: "400" },
        ],
        "body-sm": [
          "12px",
          { lineHeight: "16px", letterSpacing: "0.01em", fontWeight: "400" },
        ],
        "label-lg": [
          "14px",
          { lineHeight: "20px", letterSpacing: "0.01em", fontWeight: "600" },
        ],
        "label-md": [
          "12px",
          { lineHeight: "16px", letterSpacing: "0.02em", fontWeight: "600" },
        ],
        "label-sm": [
          "11px",
          { lineHeight: "14px", letterSpacing: "0.03em", fontWeight: "500" },
        ],
        "mono-sm": [
          "12px",
          { lineHeight: "18px", letterSpacing: "0px", fontWeight: "500" },
        ],
      },
      transitionDuration: {
        "state-change": "120ms",
        "surface-enter": "240ms",
        "surface-exit": "160ms",
      },
      transitionDelay: {
        "state-change": "0ms",
        "surface-enter": "0ms",
        "surface-exit": "0ms",
      },
      transitionTimingFunction: {
        "state-change": "ease-out",
        "surface-enter": "cubic-bezier(0.2, 0, 0, 1)",
        "surface-exit": "cubic-bezier(0.3, 0, 1, 1)",
      },
    },
  },
};
