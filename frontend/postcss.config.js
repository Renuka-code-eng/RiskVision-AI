// Stop PostCSS config lookup inside frontend/ so ancestor directories are never loaded.
// Tailwind CSS v4 is compiled directly via @tailwindcss/vite in vite.config.ts.
export default {
  plugins: {},
};
