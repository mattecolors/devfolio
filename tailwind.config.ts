import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: "var(--bg)",
          raised: "var(--bg-raised)",
          subtle: "var(--bg-subtle)",
        },
        content: {
          1: "var(--text-1)",
          2: "var(--text-2)",
          3: "var(--text-3)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          hover: "var(--accent-hover)",
          subtle: "var(--accent-subtle)",
          text: "var(--accent-text)",
        },
        verified: {
          DEFAULT: "var(--verified)",
          subtle: "var(--verified-subtle)",
        },
        warm: {
          DEFAULT: "var(--warm)",
          subtle: "var(--warm-subtle)",
        },
        info: {
          DEFAULT: "var(--info)",
          subtle: "var(--info-subtle)",
        },
        line: {
          DEFAULT: "var(--border)",
          subtle: "var(--border-subtle)",
        },
      },
      fontFamily: {
        display: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      fontSize: {
        hero: ["clamp(2.5rem,5vw,4rem)", { lineHeight: "1.1", letterSpacing: "-0.03em" }],
        section: ["2.5rem", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
      },
      animation: {
        shimmer: "shimmer 2s infinite linear",
        "ring-draw": "ringDraw 0.6s ease-out forwards",
        "float-slow": "floatSlow 8s ease-in-out infinite",
        "float-slower": "floatSlow 12s ease-in-out infinite",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        ringDraw: {
          "0%": { strokeDashoffset: "283" },
          "100%": { strokeDashoffset: "0" },
        },
        floatSlow: {
          "0%, 100%": { transform: "translateY(0) rotate(0deg)" },
          "50%": { transform: "translateY(-8px) rotate(3deg)" },
        },
      },
      backgroundImage: {
        "mesh-gradient":
          "radial-gradient(ellipse at 20% 30%, var(--accent-subtle) 0%, transparent 50%), radial-gradient(ellipse at 80% 70%, var(--info-subtle) 0%, transparent 50%), radial-gradient(ellipse at 50% 50%, var(--warm-subtle) 0%, transparent 60%)",
      },
      boxShadow: {
        card: "0 4px 24px rgba(0, 0, 0, 0.15)",
        preview: "0 8px 32px rgba(0, 0, 0, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
