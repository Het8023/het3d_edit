import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
    plugins: [vue()],
    resolve: {
        dedupe: ["vue"],
    },
    optimizeDeps: {
        exclude: ["het3d", "monaco-editor"],
    },
    server: {
        host: "127.0.0.1",
        port: 5173,
        proxy: {
            "/api": {
                // target: "https://jsonplaceholder.typicode.com/posts",
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/api/, ""),
            },
        },
    },
});
