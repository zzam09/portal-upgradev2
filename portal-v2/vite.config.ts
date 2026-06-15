import { defineConfig } from "vite";
import path from "path";

const port = Number(process.env.PORT) || 3000;

export default defineConfig({
  root: path.resolve(import.meta.dirname),
  appType: "mpa",
  build: {
    outDir: path.resolve(import.meta.dirname, "dist"),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: path.resolve(import.meta.dirname, "index.html"),
        login: path.resolve(import.meta.dirname, "pages/login.html"),
        user: path.resolve(import.meta.dirname, "pages/user.html"),
        notifications: path.resolve(import.meta.dirname, "pages/notifications.html"),
        admin: path.resolve(import.meta.dirname, "pages/hq-control-7x9k.html"),
        adminNotifications: path.resolve(import.meta.dirname, "pages/admin-notifications.html"),
      },
    },
  },
  server: {
    port,
    host: "0.0.0.0",
    allowedHosts: true,
  },
  preview: {
    port,
    host: "0.0.0.0",
    allowedHosts: true,
  },
});
