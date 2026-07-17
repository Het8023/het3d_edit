import { computed, nextTick, ref, watch } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
    RiAlignBottom as AlignBottom,
    RiAlignCenter as AlignCenter,
    RiAlignLeft as AlignLeft,
    RiAlignRight as AlignRight,
    RiAlignTop as AlignTop,
    RiAlignVertically as AlignVertically,
} from "@remixicon/vue";
import {
    buildSceneTree,
    cloneData,
    findModelById,
    flattenModels,
} from "../../utils/sceneObjects";
import { sanitizeObjectDataBindings } from "./useEditorDataBindings";

export function useEditorSelection({ sceneData, selectedIds, canvasRef, markDirty }) {
    const treeKeyword = ref("");
    const treeRef = ref(null);
    const expandedTreeNodeIds = ref([]);
    const visibleTreeObjects = computed(() => sceneData.value?.models || []);
    const treeData = computed(() => buildSceneTree(visibleTreeObjects.value));
    const allSceneObjects = computed(() => flattenModels(sceneData.value?.models || []));
    const selectedObjects = computed(() =>
        allSceneObjects.value.filter((object) => selectedIds.value.includes(object.id)),
    );
    const activeObject = computed(() => selectedObjects.value[0] || null);
    const activeObjectParent = computed(() => {
        if (!activeObject.value?.parentId) return null;
        return findModelById(sceneData.value?.models || [], activeObject.value.parentId);
    });
    const activeObjectChildren = computed(() => activeObject.value?.children || []);
    const activeObjectSourceMeta = computed(() => {
        const source = activeObject.value?.source;
        if (!source || typeof source !== "object") return [];
        return Object.entries(source).map(([key, value]) => ({
            key,
            label: sourceLabelMap[key] || key,
            value: formatMetaValue(value),
        }));
    });

    const iconShapeOptions = [
        { label: "圆形", value: "circle" },
        { label: "圆角方形", value: "rounded" },
        { label: "方形", value: "square" },
        { label: "菱形", value: "diamond" },
    ];
    const alignmentGroups = [
        { axis: "x", label: "X 轴", options: createAlignmentOptions(AlignLeft, AlignCenter, AlignRight) },
        { axis: "y", label: "Y 轴", options: createAlignmentOptions(AlignBottom, AlignVertically, AlignTop) },
        { axis: "z", label: "Z 轴", options: createAlignmentOptions(AlignLeft, AlignCenter, AlignRight) },
    ];

    watch(treeKeyword, (value) => treeRef.value?.filter(value));

    function handleTreeNodeClick(node) {
        selectObject(node.selectableId || node.id);
    }

    function getTreeObject(node) {
        if (node.selectableId) return null;
        return findModelById(sceneData.value?.models || [], node.id);
    }

    function isTreeActionable(node) {
        return Boolean(getTreeObject(node));
    }

    function handleTreeNodeExpand(node) {
        if (!expandedTreeNodeIds.value.includes(node.id)) {
            expandedTreeNodeIds.value = [...expandedTreeNodeIds.value, node.id];
        }
    }

    function handleTreeNodeCollapse(node) {
        expandedTreeNodeIds.value = expandedTreeNodeIds.value.filter((id) => id !== node.id);
    }

    function restoreTreeExpandedState() {
        nextTick(() => {
            expandedTreeNodeIds.value.forEach((id) => {
                const treeNode = treeRef.value?.getNode(id);
                if (treeNode) treeNode.expanded = true;
            });
        });
    }

    async function toggleTreeNodeVisible(node) {
        const object = getTreeObject(node);
        if (!object) return;
        const expandedIds = [...expandedTreeNodeIds.value];
        const nextVisible = object.visible === false;
        const updated = await canvasRef.value?.setObjectVisible(object.id, nextVisible);
        if (!updated) return;
        expandedTreeNodeIds.value = expandedIds;
        object.visible = nextVisible;
        restoreTreeExpandedState();
        markDirty();
    }

    async function confirmDeleteTreeNode(node) {
        const object = getTreeObject(node);
        if (!object) return;
        try {
            await ElMessageBox.confirm(
                `确定删除「${object.name}」吗？删除后会同时移除它的子对象。`,
                "删除确认",
                {
                    confirmButtonText: "删除",
                    cancelButtonText: "取消",
                    type: "warning",
                    confirmButtonClass: "el-button--danger",
                },
            );
        } catch {
            return;
        }
        const deletedIds = await canvasRef.value?.deleteObjects([object.id]);
        if (!deletedIds?.length) return;
        expandedTreeNodeIds.value = expandedTreeNodeIds.value.filter(
            (id) => !deletedIds.includes(id),
        );
        selectedIds.value = selectedIds.value.filter((id) => !deletedIds.includes(id));
        markDirty();
        ElMessage.success("已删除");
    }

    function selectObject(id) {
        selectedIds.value = [id];
        nextTick(() => treeRef.value?.setCurrentKey(id));
    }

    function handleCanvasSelect(payload) {
        selectedIds.value = payload.selectedIds;
        nextTick(() => treeRef.value?.setCurrentKey(selectedIds.value[0] || null));
    }

    function alignSelectedObjects(axis, mode) {
        if (selectedObjects.value.length < 2) return;
        const values = selectedObjects.value.map((object) => Number(object.position?.[axis]) || 0);
        const target =
            mode === "min"
                ? Math.min(...values)
                : mode === "max"
                  ? Math.max(...values)
                  : values.reduce((sum, value) => sum + value, 0) / values.length;
        selectedObjects.value.forEach((object) => {
            object.position = { ...(object.position || {}), [axis]: roundNumber(target) };
            canvasRef.value?.updateSceneObject(cloneData(object));
        });
        markDirty();
    }

    function deleteSelected() {
        canvasRef.value?.deleteSelected();
        selectedIds.value = [];
        markDirty();
    }

    function applyObjectEdit() {
        if (!activeObject.value) return;
        sanitizeObjectDataBindings(activeObject.value);
        canvasRef.value?.updateSceneObject(cloneData(activeObject.value));
        markDirty();
    }

    function applyObjectColorEdit() {
        if (!activeObject.value) return;
        if (["importedLayer", "importedModel"].includes(activeObject.value.type)) {
            activeObject.value.source = {
                ...(activeObject.value.source || {}),
                materialColorOverride: true,
            };
        }
        applyObjectEdit();
    }

    return {
        treeKeyword,
        treeRef,
        expandedTreeNodeIds,
        treeData,
        allSceneObjects,
        selectedObjects,
        activeObject,
        activeObjectParent,
        activeObjectChildren,
        activeObjectSourceMeta,
        iconShapeOptions,
        alignmentGroups,
        handleTreeNodeClick,
        isTreeActionable,
        handleTreeNodeExpand,
        handleTreeNodeCollapse,
        toggleTreeNodeVisible,
        confirmDeleteTreeNode,
        selectObject,
        handleCanvasSelect,
        alignSelectedObjects,
        deleteSelected,
        applyObjectEdit,
        applyObjectColorEdit,
    };
}

const sourceLabelMap = {
    layerId: "图层 ID",
    layerIndex: "图层索引",
    layerNodeName: "图层节点",
    materialColorOverride: "颜色覆盖",
    meshCount: "Mesh 数量",
    meshIndex: "Mesh 索引",
    meshIndices: "Mesh 索引集",
    meshes: "Mesh 列表",
    modelPath: "模型路径",
    originMode: "原点模式",
    originOffset: "原点偏移",
    selectionLevel: "选择层级",
    sourceUrl: "来源地址",
};

function createAlignmentOptions(minIcon, centerIcon, maxIcon) {
    return [
        { label: "最小", mode: "min", icon: minIcon },
        { label: "居中", mode: "center", icon: centerIcon },
        { label: "最大", mode: "max", icon: maxIcon },
    ];
}

function roundNumber(value) {
    return Math.round(Number(value || 0) * 1000) / 1000;
}

function formatMetaValue(value) {
    if (value === null || value === undefined || value === "") return "-";
    if (Array.isArray(value)) return `${value.length} 项`;
    if (typeof value === "object") {
        const entries = Object.entries(value);
        if (["x", "y", "z"].every((key) => Object.prototype.hasOwnProperty.call(value, key))) {
            return entries.map(([key, item]) => `${key}: ${item}`).join(", ");
        }
        return `${entries.length} 项`;
    }
    return String(value);
}
