import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        /**
         * Accent — indigo/blue-violet developer-tool accent.
         * Legacy `brand-*` keys are preserved so existing usages
         * (bg-brand, text-brand, hover:bg-brand-hover) adopt the new accent.
         */
        brand: {
          DEFAULT: "#6366f1",
          hover: "#7376f4",
          strong: "#4f46e5",
          muted: "rgba(99, 102, 241, 0.14)",
          ring: "rgba(99, 102, 241, 0.55)",
        },
        accent: {
          DEFAULT: "#6366f1",
          hover: "#7376f4",
          violet: "#8b5cf6",
          cyan: "#22d3ee",
        },
        /** App shell base — deep near-black, not pure black. */
        app: {
          DEFAULT: "#050506",
          deep: "#020203",
          raised: "#0a0a0d",
        },
        /**
         * Sidebar — remapped to translucent dark glass.
         * Keeps existing sidebar-* class usages working.
         */
        sidebar: {
          DEFAULT: "#070709",
          hover: "rgba(255, 255, 255, 0.055)",
          border: "rgba(255, 255, 255, 0.07)",
          text: "#9b9da8",
          active: "#f5f5f7",
        },
        /**
         * Surfaces — translucent white overlays on the dark shell.
         * Keeps existing surface-* class usages working.
         */
        surface: {
          DEFAULT: "#050506",
          card: "rgba(255, 255, 255, 0.025)",
          raised: "rgba(255, 255, 255, 0.05)",
          border: "rgba(255, 255, 255, 0.08)",
          "border-strong": "rgba(255, 255, 255, 0.14)",
        },
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
      },
      boxShadow: {
        card: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 12px 30px -18px rgba(0,0,0,0.9)",
        elevated:
          "0 1px 0 0 rgba(255,255,255,0.05) inset, 0 24px 60px -28px rgba(0,0,0,0.95)",
        glow: "0 0 0 1px rgba(99,102,241,0.35), 0 14px 40px -16px rgba(99,102,241,0.55)",
        "glow-sm": "0 8px 26px -14px rgba(99,102,241,0.65)",
      },
      backgroundImage: {
        "accent-gradient":
          "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
        "glass-sheen":
          "linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0) 40%)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in-fast": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
        "fade-in-fast": "fade-in-fast 0.2s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
