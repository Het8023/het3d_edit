<template>
    <Het3d
        ref="het3dRef"
        class="scene-canvas-adapter"
        :project-id="projectId"
        :scene-id="sceneId"
        :scene-data="sceneData"
        :mode="mode"
        :selected-ids="selectedIds"
        :scene-loader="getSceneById"
        :project-scene-loader="getSceneByProjectId"
        :asset-loader="loadAsset"
        :request-handler="sendConfiguredRequest"
        :device-popover-component="DevicePopover"
        :notify="notifyHet3d"
        @select="forwardSelect"
        @scene-ready="forwardSceneReady"
        @scene-change="forwardSceneChange"
        @thumbnail-ready="forwardThumbnailReady"
        @device-popover="forwardDevicePopover"
        @animation-catalog-ready="forwardAnimationCatalogReady"
        @animation-state-change="forwardAnimationStateChange"
        @animation-finish="forwardAnimationFinish"
        @animation-error="forwardAnimationError"
        @message="forwardMessage" />
</template>

<script setup>
import { ref } from "vue";
import { ElMessage } from "element-plus";
import Het3d from "het3d";
import "het3d/style.css";
import { sendConfiguredRequest } from "../services/http";
import { getAsset, getSceneById, getSceneByProjectId } from "../services/db";
import DevicePopover from "./scene/DevicePopover.vue";

defineProps({
    projectId: {
        type: String,
        default: "",
    },
    sceneId: {
        type: String,
        default: "",
    },
    sceneData: {
        type: Object,
        default: null,
    },
    mode: {
        type: String,
        default: "edit",
    },
    selectedIds: {
        type: Array,
        default: () => [],
    },
});

const emit = defineEmits([
    "select",
    "scene-ready",
    "scene-change",
    "thumbnail-ready",
    "device-popover",
    "animation-catalog-ready",
    "animation-state-change",
    "animation-finish",
    "animation-error",
    "message",
]);

const het3dRef = ref(null);

async function loadAsset(assetId) {
    return (await getAsset(assetId)) || null;
}

function notifyHet3d(payload = {}) {
    const message = String(payload.message || "").trim();
    if (!message) return;
    if (payload.type === "success") {
        ElMessage.success(message);
    } else if (payload.type === "warning") {
        ElMessage.warning(message);
    } else if (payload.type === "error") {
        ElMessage.error(message);
    } else {
        ElMessage.info(message);
    }
}

function forwardSelect(payload) {
    emit("select", payload);
}

function forwardSceneReady(payload) {
    emit("scene-ready", payload);
}

function forwardSceneChange(payload) {
    emit("scene-change", payload);
}

function forwardThumbnailReady(payload) {
    emit("thumbnail-ready", payload);
}

function forwardDevicePopover(payload) {
    emit("device-popover", payload);
}

function forwardAnimationCatalogReady(payload) {
    emit("animation-catalog-ready", payload);
}

function forwardAnimationStateChange(payload) {
    emit("animation-state-change", payload);
}

function forwardAnimationFinish(payload) {
    emit("animation-finish", payload);
}

function forwardAnimationError(payload) {
    emit("animation-error", payload);
}

function forwardMessage(payload) {
    emit("message", payload);
}

function callHet3d(method, ...args) {
    const api = het3dRef.value;
    return api?.[method]?.(...args);
}

defineExpose({
    get data() {
        return het3dRef.value?.data ?? null;
    },
    get active() {
        return het3dRef.value?.active ?? [];
    },
    setValue: (...args) => callHet3d("setValue", ...args),
    showDevicePopover: (...args) => callHet3d("showDevicePopover", ...args),
    explodeModel: (...args) => callHet3d("explodeModel", ...args),
    getAnimationCatalog: (...args) => callHet3d("getAnimationCatalog", ...args),
    playObjectAnimations: (...args) => callHet3d("playObjectAnimations", ...args),
    playAnimation: (...args) => callHet3d("playAnimation", ...args),
    pauseAnimation: (...args) => callHet3d("pauseAnimation", ...args),
    resumeAnimation: (...args) => callHet3d("resumeAnimation", ...args),
    stopAnimation: (...args) => callHet3d("stopAnimation", ...args),
    restartAnimation: (...args) => callHet3d("restartAnimation", ...args),
    seekAnimation: (...args) => callHet3d("seekAnimation", ...args),
    getAnimationState: (...args) => callHet3d("getAnimationState", ...args),
    stopAllAnimations: (...args) => callHet3d("stopAllAnimations", ...args),
    applyAnimationSettings: (...args) => callHet3d("applyAnimationSettings", ...args),
    loadScene: (...args) => callHet3d("loadScene", ...args),
    reloadScene: (...args) => callHet3d("reloadScene", ...args),
    captureThumbnail: (...args) => callHet3d("captureThumbnail", ...args),
    resetCamera: (...args) => callHet3d("resetCamera", ...args),
    focusSelection: (...args) => callHet3d("focusSelection", ...args),
    selectAllMeshes: (...args) => callHet3d("selectAllMeshes", ...args),
    selectAllSelectableObjects: (...args) => callHet3d("selectAllSelectableObjects", ...args),
    setTransformMode: (...args) => callHet3d("setTransformMode", ...args),
    addPrimitive: (...args) => callHet3d("addPrimitive", ...args),
    addObjectFromResource: (...args) => callHet3d("addObjectFromResource", ...args),
    copySelectedObjects: (...args) => callHet3d("copySelectedObjects", ...args),
    pasteCopiedObjects: (...args) => callHet3d("pasteCopiedObjects", ...args),
    importModelFile: (...args) => callHet3d("importModelFile", ...args),
    updateSceneObject: (...args) => callHet3d("updateSceneObject", ...args),
    setObjectVisible: (...args) => callHet3d("setObjectVisible", ...args),
    applyCanvasSettings: (...args) => callHet3d("applyCanvasSettings", ...args),
    applyLightSettings: (...args) => callHet3d("applyLightSettings", ...args),
    applyCameraSettings: (...args) => callHet3d("applyCameraSettings", ...args),
    deleteObjects: (...args) => callHet3d("deleteObjects", ...args),
    deleteSelected: (...args) => callHet3d("deleteSelected", ...args),
    getSceneSnapshot: (...args) => callHet3d("getSceneSnapshot", ...args),
    on: (...args) => callHet3d("on", ...args),
    off: (...args) => callHet3d("off", ...args),
    once: (...args) => callHet3d("once", ...args),
    emit: (...args) => callHet3d("emit", ...args),
});
</script>

<style scoped>
.scene-canvas-adapter {
    display: block;
    width: 100%;
    height: 100%;
}
</style>
