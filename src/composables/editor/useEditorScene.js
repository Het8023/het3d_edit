import { onMounted, ref } from "vue";
import { ElMessage } from "element-plus";
import { getProject, getSceneByProjectId, saveScene } from "../../services/db";
import { cloneData, normalizeScene } from "../../utils/sceneObjects";
import { sanitizeSceneDataBindings } from "./useEditorDataBindings";

export function useEditorScene({
    projectId,
    router,
    project,
    sceneData,
    selectedIds,
    canvasRef,
    dirty,
}) {
    const fileInputRef = ref(null);
    const sceneSettingsTab = ref("scene");
    const objectPropertyTab = ref("property");
    const objectPanelSections = ref(["basic", "transform", "state", "material"]);
    const transformMode = ref("translate");

    onMounted(async () => {
        project.value = await getProject(projectId);
        const scene = await getSceneByProjectId(projectId);
        sceneData.value = scene ? normalizeScene(scene) : null;
    });

    function goHome() {
        router.push("/");
    }

    function getCurrentSceneSnapshot() {
        if (!canvasRef.value || !sceneData.value) return null;
        const snapshot = {
            ...canvasRef.value.getSceneSnapshot(),
            httpsConfig: cloneData(sceneData.value.httpsConfig),
            animationSettings: cloneData(sceneData.value.animationSettings),
        };
        sanitizeSceneDataBindings(snapshot);
        return snapshot;
    }

    function openPreview() {
        const snapshot = getCurrentSceneSnapshot();
        if (snapshot && typeof window !== "undefined") {
            const snapshotText = JSON.stringify(snapshot);
            const previewStorageKey = `three-placement-preview:${projectId}`;
            try {
                window.sessionStorage.setItem(previewStorageKey, snapshotText);
                window.localStorage.setItem(previewStorageKey, snapshotText);
            } catch (error) {
                console.warn("Failed to store preview scene snapshot", error);
            }
        }
        const previewRoute = router.resolve({ name: "preview", params: { projectId } });
        const previewWindow = window.open(previewRoute.href, "_blank");
        if (previewWindow) previewWindow.opener = null;
        else router.push({ name: "preview", params: { projectId } });
    }

    function handleSceneChange(payload) {
        const currentHttpsConfig = sceneData.value?.httpsConfig;
        const currentAnimationSettings = sceneData.value?.animationSettings;
        sceneData.value = {
            ...payload.scene,
            httpsConfig: currentHttpsConfig
                ? cloneData(currentHttpsConfig)
                : payload.scene.httpsConfig,
            animationSettings: currentAnimationSettings
                ? cloneData(currentAnimationSettings)
                : payload.scene.animationSettings,
        };
        markDirty();
    }

    function applySceneSettings() {
        canvasRef.value?.applyCanvasSettings(sceneData.value.canvas);
        markDirty();
    }

    function applyLightSettings() {
        canvasRef.value?.applyLightSettings(sceneData.value.lights);
        markDirty();
    }

    function applyCameraSettings() {
        canvasRef.value?.applyCameraSettings(sceneData.value.camera);
        markDirty();
    }

    function applyAnimationSettings() {
        canvasRef.value?.applyAnimationSettings(sceneData.value.animationSettings);
        markDirty();
    }

    function resetCamera() {
        canvasRef.value?.resetCamera();
        const snapshot = canvasRef.value?.getSceneSnapshot();
        if (snapshot) {
            sceneData.value = {
                ...snapshot,
                httpsConfig: cloneData(sceneData.value?.httpsConfig || snapshot.httpsConfig),
            };
        }
        markDirty();
    }

    function setTransformMode(mode) {
        transformMode.value = mode;
        canvasRef.value?.setTransformMode(mode);
    }

    async function handleImportFile(event) {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        const imported = await canvasRef.value?.importModelFile(file);
        if (imported) markDirty();
    }

    async function saveCurrentScene() {
        const snapshot = getCurrentSceneSnapshot();
        if (!snapshot) return;
        const thumbnail = canvasRef.value.captureThumbnail();
        sceneData.value = await saveScene(snapshot, thumbnail);
        dirty.value = false;
        ElMessage.success("场景已保存，缩略图已更新");
    }

    function markDirty() {
        dirty.value = true;
    }

    return {
        fileInputRef,
        sceneSettingsTab,
        objectPropertyTab,
        objectPanelSections,
        transformMode,
        goHome,
        getCurrentSceneSnapshot,
        openPreview,
        handleSceneChange,
        applySceneSettings,
        applyLightSettings,
        applyCameraSettings,
        applyAnimationSettings,
        resetCamera,
        setTransformMode,
        handleImportFile,
        saveCurrentScene,
        markDirty,
    };
}
