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
        brand: {
          red: {
            DEFAULT: "#E50914",
            hover: "#C7000B",
            light: "#FFF0F0",
            dark: "#990000"
          },
          black: {
            DEFAULT: "#111111",
            pure: "#000000",
            surface: "#1A1A1A",
            subtle: "#2A2A2A",
            muted: "#666666",
            border: "#E5E5E5"
          },
          white: {
            DEFAULT: "#FFFFFF",
            cream: "#FAFAFA",
            off: "#F5F5F7"
          }
        }
      },
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
        display: ["var(--font-montserrat)", "sans-serif"]
      },
      letterSpacing: {
        widest: ".2em",
        tighter: "-.04em"
      }
    },
  },
  plugins: [],
};
export default config;
