import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        slate: {
          950: "#0a0e14",
          900: "#0f1419",
          850: "#151b24",
          800: "#1a2230",
          750: "#1f2937",
          700: "#2a3544",
          600: "#3d4f63",
          500: "#5a6b7d",
          400: "#8b9cb0",
          300: "#b4c1d0",
          200: "#d4dce6",
          100: "#eef2f6",
        },
        teal: {
          DEFAULT: "#00d4aa",
          50: "#e6fff9",
          100: "#b3ffec",
          200: "#80ffdf",
          300: "#4dffd2",
          400: "#1affc5",
          500: "#00d4aa",
          600: "#00a888",
          700: "#007c66",
          800: "#005044",
          900: "#002422",
        },
      },
      fontFamily: {
        display: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      animation: {
        "fade-up": "fadeUp 0.5s ease-out forwards",
        "fade-in": "fadeIn 0.4s ease-out forwards",
        shimmer: "shimmer 2s infinite linear",
        ticker: "ticker 40s linear infinite",
        pulse-glow: "pulseGlow 3s ease-in-out infinite",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        ticker: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 20px rgba(0, 212, 170, 0.15)" },
          "50%": { boxShadow: "0 0 40px rgba(0, 212, 170, 0.3)" },
        },
      },
      backgroundImage: {
        noise: "url('/noise.svg')",
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
      },
    },
  },
  plugins: [],
};

export default config;
