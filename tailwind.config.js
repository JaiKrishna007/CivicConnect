const { fontFamily } = require("tailwindcss/defaultTheme");

module.exports = {
  mode: "jit",
  purge: ["./index.html", "./src/**/*.{vue,js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", ...fontFamily.sans],
      },
      borderRadius: {
        DEFAULT: "8px",
        secondary: "4px",
        container: "12px",
        xl: "16px",
        "2xl": "24px",
      },
      boxShadow: {
        DEFAULT: "0 1px 4px rgba(0, 0, 0, 0.4)",
        hover: "0 4px 12px rgba(0, 0, 0, 0.5)",
        glass: "0 8px 32px 0 rgba(0, 0, 0, 0.37)",
        heavy: "0 16px 40px -8px rgba(0, 0, 0, 0.8)",
      },
      colors: {
        background: "#000000",
        surface: "#161617",
        surfaceHover: "#262626",
        borderDark: "#333333",
        primary: {
          DEFAULT: "#FFFFFF",
          hover: "#F5F5F7",
          dark: "#E5E5EA",
        },
        secondary: {
          DEFAULT: "#86868B",
          hover: "#A1A1A6",
        },
        accent: {
          DEFAULT: "#FFFFFF",
          hover: "#E5E5EA",
        },
        danger: {
          DEFAULT: "#EF4444",
          hover: "#DC2626",
        },
        warning: {
          DEFAULT: "#F59E0B",
          hover: "#D97706",
        },
        success: {
          DEFAULT: "#10B981",
          hover: "#059669",
        },
      },
      spacing: {
        "form-field": "16px",
        section: "32px",
      },
      borderWidth: {
        DEFAULT: "1.5px",
        "1.5": "1.5px",
        "2": "2px",
      },
      animation: {
        "slide-up": "slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "slide-in-right": "slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "fade-in": "fadeIn 0.2s ease-out forwards",
      },
      keyframes: {
        slideUp: {
          "0%": { transform: "translateY(20px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        slideInRight: {
          "0%": { transform: "translateX(20px)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
    },
  },
  variants: {
    extend: {
      boxShadow: ["hover", "active"],
      backgroundColor: ["active"],
      transform: ["hover", "active"],
    },
  },
};
