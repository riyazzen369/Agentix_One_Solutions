import type { Config } from "tailwindcss";

const config: Config = {
  // Hover styles apply only on devices with a real pointer, so they do not stick after a tap on phones.
  future: { hoverOnlyWhenSupported: true },
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "clamp(1rem, 4vw, 2.5rem)", screens: { "2xl": "1360px" } },
    extend: {
      colors: {
        // Black + neon purple theme (from the Agentix logo). The token is still called "teal" so every class keeps working; its value is now neon purple. All pairs meet WCAG AA on base/surface.
        canvas: "#050505",
        surface: "#0e0e0e",
        "surface-2": "#171717",
        fg: "#f5f5f5",
        muted: "#a3a3a3",
        line: "#2a2a2a",
        teal: { DEFAULT: "#bb4eff", soft: "#e0b3ff", deep: "#7a1fd6" },
      },
      fontFamily: {
        display: ["var(--font-grotesk)", '"Grotesk Rupee"', "system-ui", "sans-serif"],
        sans: ["var(--font-inter)", '"Inter Rupee"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        brut: "none",
        "brut-lg": "0 0 0 1px #bb4eff",
        "brut-sm": "none",
        glow: "0 0 40px -12px rgba(187,78,255,0.45)",
      },
      borderRadius: { brut: "10px" },
    },
  },
  plugins: [],
};
export default config;
