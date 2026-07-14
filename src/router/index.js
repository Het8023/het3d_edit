import { createRouter, createWebHistory } from "vue-router";
import HomeView from "../views/HomeView.vue";
import EditorView from "../views/EditorView.vue";
import PreviewView from "../views/PreviewView.vue";

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: "/",
            name: "home",
            component: HomeView,
        },
        {
            path: "/editor/:projectId",
            name: "editor",
            component: EditorView,
            props: true,
        },
        {
            path: "/preview/:projectId",
            name: "preview",
            component: PreviewView,
            props: true,
        },
    ],
});

export default router;
