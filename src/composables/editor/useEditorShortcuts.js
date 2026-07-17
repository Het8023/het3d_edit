import { onBeforeUnmount, onMounted } from "vue";
import { ElMessage } from "element-plus";

export function useEditorShortcuts({
    canvasRef,
    saveCurrentScene,
    deleteSelected,
    selectedIds,
    setTransformMode,
    markDirty,
}) {
    let lastShortcutPasteAt = 0;

    onMounted(() => {
        window.addEventListener("keydown", handleShortcut, true);
        window.addEventListener("paste", handlePasteEvent, true);
    });

    onBeforeUnmount(() => {
        window.removeEventListener("keydown", handleShortcut, true);
        window.removeEventListener("paste", handlePasteEvent, true);
    });

    function copySelectedObjects() {
        const count = canvasRef.value?.copySelectedObjects?.() || 0;
        if (!count) {
            ElMessage.warning("请先选择要复制的模型");
            return;
        }
        ElMessage.success(`已复制 ${count} 个模型`);
    }

    async function pasteCopiedObjects() {
        const pastedObjects = await canvasRef.value?.pasteCopiedObjects?.();
        if (!pastedObjects?.length) {
            ElMessage.warning("没有可粘贴的模型");
            return;
        }
        markDirty();
        ElMessage.success(`已粘贴 ${pastedObjects.length} 个模型`);
    }

    function handlePasteEvent(event) {
        if (isEditableShortcutTarget(event.target) || !isCanvasShortcutTarget(event.target)) return;
        if (Date.now() - lastShortcutPasteAt < 300) return;
        event.preventDefault();
        pasteCopiedObjects();
    }

    function handleShortcut(event) {
        if (isEditableShortcutTarget(event.target)) return;
        const shortcutKey = event.ctrlKey || event.metaKey;
        const key = event.key.toLowerCase();
        if (shortcutKey && isShortcutKey(event, "s")) {
            event.preventDefault();
            saveCurrentScene();
        } else if (shortcutKey && isShortcutKey(event, "c")) {
            if (!isCanvasShortcutTarget(event.target)) return;
            event.preventDefault();
            copySelectedObjects();
        } else if (shortcutKey && isShortcutKey(event, "v")) {
            if (!isCanvasShortcutTarget(event.target)) return;
            event.preventDefault();
            lastShortcutPasteAt = Date.now();
            pasteCopiedObjects();
        } else if (event.key === "Escape") selectedIds.value = [];
        else if (event.key === "Delete" || event.key === "Backspace") deleteSelected();
        else if (key === "w") setTransformMode("translate");
        else if (key === "e") setTransformMode("rotate");
        else if (key === "r") setTransformMode("scale");
        else if (key === "f") canvasRef.value?.focusSelection();
        else if (shortcutKey && key === "a") {
            event.preventDefault();
            canvasRef.value?.selectAllSelectableObjects();
        }
    }

    function isEditableShortcutTarget(target) {
        const tagName = target?.tagName?.toLowerCase();
        const element = getShortcutElement(target);
        return (
            tagName === "input" ||
            tagName === "textarea" ||
            target?.isContentEditable ||
            Boolean(element?.closest?.(".monaco-editor, .monaco-editor-background, .inputarea"))
        );
    }

    function getShortcutElement(target) {
        return target?.closest ? target : target?.parentElement || null;
    }

    function isCanvasShortcutTarget(target) {
        const targetElement = getShortcutElement(target);
        const activeElement =
            typeof document === "undefined" ? null : getShortcutElement(document.activeElement);
        return Boolean(
            targetElement?.closest?.(".scene-canvas") ||
                activeElement?.closest?.(".scene-canvas"),
        );
    }

    function isShortcutKey(event, value) {
        const key = String(value || "").toLowerCase();
        return event.key?.toLowerCase() === key || event.code === `Key${key.toUpperCase()}`;
    }

    return { copySelectedObjects, pasteCopiedObjects };
}
