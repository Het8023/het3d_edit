import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
    normalizeBuiltInAnimation,
    normalizeCustomAnimation,
    validateCustomAnimation,
} from "het3d";
import { cloneData, createId } from "../../utils/sceneObjects";

export function useEditorAnimations({
    activeObject,
    allSceneObjects,
    canvasRef,
    applyObjectEdit,
}) {
    const selectedAnimationId = ref("");
    const animationCatalog = ref({ custom: [], builtIn: [] });
    const animationStates = reactive({});
    const animationDialog = reactive({
        visible: false,
        editingId: "",
        form: createEmptyAnimationForm(),
    });
    const builtInAnimationDialog = reactive({
        visible: false,
        form: {},
    });
    let statePollingTimer = null;

    const animationPropertyOptions = [
        { label: "位置-X", value: "position.x" },
        { label: "位置-Y", value: "position.y" },
        { label: "位置-Z", value: "position.z" },
        { label: "旋转-X", value: "rotation.x" },
        { label: "旋转-Y", value: "rotation.y" },
        { label: "旋转-Z", value: "rotation.z" },
        { label: "缩放-X", value: "scale.x" },
        { label: "缩放-Y", value: "scale.y" },
        { label: "缩放-Z", value: "scale.z" },
    ];
    const animationLoopModeOptions = [
        { label: "单向循环", value: "normal" },
        { label: "往返循环", value: "alternate" },
    ];
    const animationEndStateOptions = [
        { label: "恢复初始值", value: "restore" },
        { label: "保持结束值", value: "keep" },
    ];
    const animationEasingOptions = [
        { label: "线性", value: "linear" },
        { label: "缓入", value: "easeIn" },
        { label: "缓出", value: "easeOut" },
        { label: "缓入缓出", value: "easeInOut" },
    ];

    const activeObjectAnimations = computed(() =>
        Array.isArray(activeObject.value?.animations) ? activeObject.value.animations : [],
    );
    const activeBuiltInAnimations = computed(() => animationCatalog.value.builtIn || []);
    const animationObjectOptions = computed(() =>
        (allSceneObjects.value || []).map((object) => ({
            value: object.id,
            label: `${object.name || "未命名对象"} (${object.id})`,
        })),
    );
    const animationTargetObject = computed(() => {
        const targetId = animationDialog.form.targetId;
        if (!targetId || targetId === "self") return activeObject.value;
        return (allSceneObjects.value || []).find((object) => object.id === targetId) || null;
    });

    watch(
        () => activeObject.value?.id,
        () => {
            selectedAnimationId.value = activeObjectAnimations.value[0]?.id || "";
            clearAnimationStates();
            nextTick(refreshAnimationCatalog);
        },
    );

    onBeforeUnmount(() => {
        clearStatePolling();
        canvasRef.value?.stopAllAnimations?.({ restore: true });
    });

    function createEmptyAnimationForm() {
        return normalizeCustomAnimation({
            id: "",
            name: "",
            enabled: true,
            targetId: "self",
            autoPlay: true,
            delaySeconds: 0,
            loopMode: "normal",
            loopCount: 1,
            speed: 1,
            endState: "restore",
            easing: "linear",
            segments: [],
        });
    }

    function createDefaultAnimation() {
        const index = activeObjectAnimations.value.length + 1;
        const startX = Number(activeObject.value?.position?.x || 0);
        return normalizeCustomAnimation({
            id: createId("animation"),
            name: `动画${index}`,
            enabled: true,
            targetId: "self",
            autoPlay: true,
            delaySeconds: 0,
            loopMode: "normal",
            loopCount: 1,
            speed: 1,
            endState: "restore",
            easing: "linear",
            segments: [
                {
                    id: createId("segment"),
                    startTime: 0,
                    endTime: 1,
                    easing: "linear",
                    properties: [
                        {
                            id: createId("property"),
                            property: "position.x",
                            startValue: startX,
                            endValue: startX + 1,
                        },
                    ],
                },
            ],
        });
    }

    function ensureActiveObjectAnimations() {
        if (!activeObject.value) return [];
        if (!Array.isArray(activeObject.value.animations)) activeObject.value.animations = [];
        return activeObject.value.animations;
    }

    function addObjectAnimation() {
        if (!activeObject.value) return;
        const animation = createDefaultAnimation();
        animationDialog.editingId = "";
        animationDialog.form = cloneData(animation);
        animationDialog.visible = true;
    }

    function duplicateObjectAnimation() {
        const animations = ensureActiveObjectAnimations();
        if (!animations.length) return;
        const source =
            animations.find((animation) => animation.id === selectedAnimationId.value) ||
            animations[animations.length - 1];
        const duplicate = regenerateAnimationIds({
            ...cloneData(source),
            name: `${source.name || "动画"} 副本`,
        });
        animations.push(duplicate);
        selectedAnimationId.value = duplicate.id;
        applyAndRefresh();
    }

    function selectObjectAnimation(animation) {
        selectedAnimationId.value = animation.id;
    }

    function toggleObjectAnimation(animation, enabled) {
        animation.enabled = Boolean(enabled);
        selectedAnimationId.value = animation.id;
        applyAndRefresh();
    }

    function openAnimationDialog(animation) {
        if (!animation) return;
        selectedAnimationId.value = animation.id;
        animationDialog.editingId = animation.id;
        animationDialog.form = cloneData(normalizeCustomAnimation(animation));
        animationDialog.visible = true;
    }

    async function deleteObjectAnimation(animation) {
        const animations = ensureActiveObjectAnimations();
        const index = animations.findIndex((item) => item.id === animation.id);
        if (index === -1) return;
        try {
            await ElMessageBox.confirm(`确定删除「${animation.name || "动画"}」吗？`, "删除确认", {
                confirmButtonText: "删除",
                cancelButtonText: "取消",
                type: "warning",
                confirmButtonClass: "el-button--danger",
            });
        } catch {
            return;
        }
        canvasRef.value?.stopAnimation?.(createLocator(animation.id, "custom", true));
        animations.splice(index, 1);
        if (selectedAnimationId.value === animation.id) {
            selectedAnimationId.value = animations[0]?.id || "";
        }
        applyAndRefresh();
    }

    function confirmAnimationDialog() {
        const payload = normalizeCustomAnimation(animationDialog.form);
        const validation = validateCustomAnimation(payload);
        if (!validation.valid) {
            ElMessage.warning(validation.errors[0]?.message || "动画配置无效");
            return;
        }
        if (payload.targetId !== "self" && !animationTargetObject.value) {
            ElMessage.warning("动画目标对象不存在");
            return;
        }
        const animations = ensureActiveObjectAnimations();
        const duplicateName = animations.some(
            (item) =>
                item.id !== animationDialog.editingId &&
                String(item.name || "").trim() === payload.name.trim(),
        );
        if (duplicateName) {
            ElMessage.warning("当前对象内的动画名称不能重复");
            return;
        }
        const index = animations.findIndex((item) => item.id === animationDialog.editingId);
        if (index >= 0) animations.splice(index, 1, payload);
        else animations.push(payload);
        selectedAnimationId.value = payload.id;
        animationDialog.visible = false;
        applyAndRefresh();
    }

    function openBuiltInAnimationDialog(clip) {
        builtInAnimationDialog.form = cloneData(
            normalizeBuiltInAnimation({ ...clip, name: clip.name }),
        );
        builtInAnimationDialog.form.name = clip.name;
        builtInAnimationDialog.visible = true;
    }

    function toggleBuiltInAnimation(clip, enabled) {
        saveBuiltInSetting({ ...clip, enabled: Boolean(enabled) });
    }

    function confirmBuiltInAnimationDialog() {
        saveBuiltInSetting(builtInAnimationDialog.form);
        builtInAnimationDialog.visible = false;
    }

    function saveBuiltInSetting(source) {
        if (!activeObject.value) return;
        if (!Array.isArray(activeObject.value.builtInAnimations)) {
            activeObject.value.builtInAnimations = [];
        }
        const setting = normalizeBuiltInAnimation(source);
        const index = activeObject.value.builtInAnimations.findIndex(
            (item) => item.clipKey === setting.clipKey,
        );
        if (index >= 0) activeObject.value.builtInAnimations.splice(index, 1, setting);
        else activeObject.value.builtInAnimations.push(setting);
        applyAndRefresh();
    }

    function playAnimation(locator) {
        const state = animationStates[stateKey(locator)];
        const method = state?.status === "paused" ? "resumeAnimation" : "playAnimation";
        const result = canvasRef.value?.[method]?.(createLocator(locator.animationId, locator.sourceType));
        captureResult(locator, result);
    }

    function pauseAnimation(locator) {
        const result = canvasRef.value?.pauseAnimation?.(
            createLocator(locator.animationId, locator.sourceType),
        );
        captureResult(locator, result);
    }

    function restartAnimation(locator) {
        const result = canvasRef.value?.restartAnimation?.(
            createLocator(locator.animationId, locator.sourceType),
        );
        captureResult(locator, result);
    }

    function stopAllAnimations() {
        if (!activeObject.value) return;
        canvasRef.value?.stopAllAnimations?.({ objectId: activeObject.value.id, restore: true });
        Object.keys(animationStates).forEach((key) => {
            animationStates[key] = { ...animationStates[key], status: "stopped", currentTime: 0 };
        });
        clearStatePolling();
    }

    function refreshAnimationCatalog() {
        if (!activeObject.value?.id) {
            animationCatalog.value = { custom: [], builtIn: [] };
            return;
        }
        const catalog = canvasRef.value?.getAnimationCatalog?.({ objectId: activeObject.value.id });
        if (catalog) animationCatalog.value = catalog;
    }

    function handleAnimationCatalogReady(payload) {
        if (payload?.objectId === activeObject.value?.id) refreshAnimationCatalog();
    }

    function handleAnimationStateChange(payload) {
        if (payload?.objectId !== activeObject.value?.id) return;
        animationStates[`${payload.sourceType}:${payload.animationId}`] = payload.state;
        if (["playing", "delayed"].includes(payload.state?.status)) startStatePolling();
    }

    function handleAnimationFinish(payload) {
        if (payload?.objectId !== activeObject.value?.id) return;
        animationStates[`${payload.sourceType}:${payload.animationId}`] = {
            ...(animationStates[`${payload.sourceType}:${payload.animationId}`] || {}),
            status: "completed",
        };
    }

    function handleAnimationError(payload) {
        if (payload?.objectId && payload.objectId !== activeObject.value?.id) return;
        if (payload?.message) ElMessage.warning(payload.message);
    }

    function createLocator(animationId, sourceType, restore) {
        return {
            objectId: activeObject.value?.id || "",
            sourceType,
            animationId,
            ...(restore === undefined ? {} : { restore }),
        };
    }

    function captureResult(locator, result) {
        if (result?.ok && result.state) animationStates[stateKey(locator)] = result.state;
        if (result?.ok) startStatePolling();
    }

    function startStatePolling() {
        if (statePollingTimer) return;
        statePollingTimer = setInterval(pollAnimationStates, 100);
    }

    function pollAnimationStates() {
        let hasRunning = false;
        Object.entries(animationStates).forEach(([key, state]) => {
            if (!["playing", "delayed"].includes(state?.status)) return;
            const [sourceType, ...idParts] = key.split(":");
            const animationId = idParts.join(":");
            const result = canvasRef.value?.getAnimationState?.(
                createLocator(animationId, sourceType),
            );
            if (result?.ok) {
                animationStates[key] = result.state;
                hasRunning = true;
            }
        });
        if (!hasRunning) clearStatePolling();
    }

    function clearStatePolling() {
        if (!statePollingTimer) return;
        clearInterval(statePollingTimer);
        statePollingTimer = null;
    }

    function clearAnimationStates() {
        clearStatePolling();
        Object.keys(animationStates).forEach((key) => delete animationStates[key]);
    }

    function applyAndRefresh() {
        applyObjectEdit();
        nextTick(refreshAnimationCatalog);
    }

    function stateKey(locator) {
        return `${locator.sourceType}:${locator.animationId}`;
    }

    function regenerateAnimationIds(animation) {
        return normalizeCustomAnimation({
            ...animation,
            id: createId("animation"),
            segments: (animation.segments || []).map((segment) => ({
                ...segment,
                id: createId("segment"),
                properties: (segment.properties || []).map((property) => ({
                    ...property,
                    id: createId("property"),
                })),
            })),
        });
    }

    return {
        selectedAnimationId,
        animationDialog,
        builtInAnimationDialog,
        animationStates,
        activeObjectAnimations,
        activeBuiltInAnimations,
        animationObjectOptions,
        animationTargetObject,
        animationPropertyOptions,
        animationLoopModeOptions,
        animationEndStateOptions,
        animationEasingOptions,
        addObjectAnimation,
        duplicateObjectAnimation,
        selectObjectAnimation,
        toggleObjectAnimation,
        openAnimationDialog,
        deleteObjectAnimation,
        confirmAnimationDialog,
        openBuiltInAnimationDialog,
        toggleBuiltInAnimation,
        confirmBuiltInAnimationDialog,
        playAnimation,
        pauseAnimation,
        restartAnimation,
        stopAllAnimations,
        refreshAnimationCatalog,
        handleAnimationCatalogReady,
        handleAnimationStateChange,
        handleAnimationFinish,
        handleAnimationError,
    };
}
