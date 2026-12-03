import type { Config } from "tailwindcss";

const config: Config = {
  // Hover styles apply only on devices with a real pointer, so they do not stick after a tap on phones.
  future: { hoverOnlyWhenSupported: true },
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "clamp(1rem, 4vw, 2.5rem)", screens: { "2xl": "1360px" } },
    extend: {
      colors: {
        // Black + teal theme (matches stellaragents.in). All pairs below meet WCAG AA on base/surface.
        canvas: "#050505",
        surface: "#0e0e0e",
        "surface-2": "#171717",
        fg: "#f5f5f5",
        muted: "#a3a3a3",
        line: "#2a2a2a",
        teal: { DEFAULT: "#2dd4bf", soft: "#99f6e4", deep: "#0f766e" },
      },
      fontFamily: {
        display: ["var(--font-grotesk)", '"Grotesk Rupee"', "system-ui", "sans-serif"],
        sans: ["var(--font-inter)", '"Inter Rupee"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        brut: "none",
        "brut-lg": "0 0 0 1px #2dd4bf",
        "brut-sm": "none",
        glow: "0 0 40px -12px rgba(45,212,191,0.45)",
      },
      borderRadius: { brut: "10px" },
    },
  },
  plugins: [],
};
export default config;
