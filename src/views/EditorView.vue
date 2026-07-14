<template>
    <main class="editor-page">
        <header class="topbar">
            <el-button :icon="ArrowLeft" @click="goHome">返回</el-button>
            <div class="topbar-title">
                <strong>{{ project?.name || "3D 编辑器" }}</strong>
                <span>{{ dirty ? "未保存" : "已保存" }}</span>
            </div>
            <div class="toolbar">
                <el-button-group>
                    <el-button
                        :type="transformMode === 'translate' ? 'primary' : 'default'"
                        @click="setTransformMode('translate')">
                        W
                    </el-button>
                    <el-button
                        :type="transformMode === 'rotate' ? 'primary' : 'default'"
                        @click="setTransformMode('rotate')">
                        E
                    </el-button>
                    <el-button
                        :type="transformMode === 'scale' ? 'primary' : 'default'"
                        @click="setTransformMode('scale')">
                        R
                    </el-button>
                </el-button-group>
                <input
                    ref="fileInputRef"
                    class="hidden-file"
                    type="file"
                    accept=".glb,.gltf"
                    @change="handleImportFile" />
                <el-button :icon="Upload" @click="fileInputRef?.click()">导入模型</el-button>
                <el-button :icon="Aim" @click="resetCamera">重置视角</el-button>
                <el-button :icon="View" @click="openPreview">预览</el-button>
                <el-button type="primary" :icon="Check" @click="saveCurrentScene">保存</el-button>
            </div>
        </header>

        <section v-if="sceneData" class="editor-shell">
            <aside class="left-panel">
                <el-tabs v-model="activeTab" stretch>
                    <el-tab-pane label="场景结构" name="tree" lazy>
                        <SceneTreeTab
                            ref="treeRef"
                            v-model:keyword="treeKeyword"
                            :tree-data="treeData"
                            :selected-id="selectedIds[0]"
                            :expanded-tree-node-ids="expandedTreeNodeIds"
                            :is-tree-actionable="isTreeActionable"
                            @node-click="handleTreeNodeClick"
                            @node-expand="handleTreeNodeExpand"
                            @node-collapse="handleTreeNodeCollapse"
                            @toggle-visible="toggleTreeNodeVisible"
                            @delete-node="confirmDeleteTreeNode" />
                    </el-tab-pane>

                    <el-tab-pane label="模型" name="models" lazy>
                        <ModelResourcesTab
                            v-model:expanded-group-ids="expandedModelGroupIds"
                            :model-groups="modelGroups"
                            @add-group="addModelGroup"
                            @add-model="addModelToGroup"
                            @drag-start="startDrag"
                            @add-resource="addResource" />
                    </el-tab-pane>

                    <el-tab-pane label="图标" name="icons" lazy>
                        <IconResourcesTab
                            v-model:expanded-group-ids="expandedIconGroupIds"
                            :icon-groups="iconGroups"
                            @drag-start="startDrag"
                            @add-resource="addResource" />
                    </el-tab-pane>

                    <el-tab-pane label="图片" name="images" lazy>
                        <ImageResourcesTab
                            :image-resources="imageResources"
                            @drag-start="startDrag"
                            @add-resource="addResource" />
                    </el-tab-pane>
                </el-tabs>
            </aside>

            <section class="canvas-panel">
                <SceneCanvas
                    ref="canvasRef"
                    :scene-data="sceneData"
                    mode="edit"
                    :selected-ids="selectedIds"
                    @select="handleCanvasSelect"
                    @scene-change="handleSceneChange" />
            </section>

            <aside class="right-panel">
                <section v-if="selectedIds.length === 0" class="property-section">
                    <h2>场景设置</h2>
                    <el-tabs v-model="sceneSettingsTab" class="scene-settings-tabs">
                        <el-tab-pane label="场景" name="scene">
                            <SceneSettingsTab
                                :scene-data="sceneData"
                                @apply-scene-settings="applySceneSettings"
                                @apply-light-settings="applyLightSettings"
                                @apply-camera-settings="applyCameraSettings"
                                @reset-camera="resetCamera" />
                        </el-tab-pane>

                        <el-tab-pane label="HTTPS配置" name="https">
                            <HttpsSettingsTab
                                :scene-data="sceneData"
                                :https-request-state="httpsRequestState"
                                @apply-https-config="applyHttpsConfig"
                                @open-editor="openHttpsJsonEditor"
                                @run-request="runHttpsRequest({ manual: true })" />
                        </el-tab-pane>
                    </el-tabs>
                </section>

                <section
                    v-else-if="selectedIds.length === 1 && activeObject"
                    class="property-section">
                    <h2>对象属性</h2>
                    <el-tabs v-model="objectPropertyTab" class="object-property-tabs">
                        <el-tab-pane label="基础" name="property">
                            <ObjectPropertyTab
                                v-model:sections="objectPanelSections"
                                :active-object="activeObject"
                                :active-object-parent="activeObjectParent"
                                :active-object-children="activeObjectChildren"
                                :active-object-source-meta="activeObjectSourceMeta"
                                :icon-shape-options="iconShapeOptions"
                                @apply-object-edit="applyObjectEdit"
                                @apply-object-color-edit="applyObjectColorEdit"
                                @delete-selected="deleteSelected" />
                        </el-tab-pane>

                        <!-- <el-tab-pane label="动画" name="animations">
                            <ObjectAnimationsTab
                                :animations="activeObjectAnimations"
                                :selected-animation-id="selectedAnimationId"
                                @add-animation="addObjectAnimation"
                                @duplicate-animation="duplicateObjectAnimation"
                                @select-animation="selectObjectAnimation"
                                @toggle-animation="toggleObjectAnimation"
                                @edit-animation="openAnimationDialog"
                                @delete-animation="deleteObjectAnimation" />
                        </el-tab-pane> -->

                        <el-tab-pane label="数据" name="data">
                            <ObjectDataBindingsTab
                                :active-data-bindings="activeDataBindings"
                                :format-data-binding-value="formatDataBindingValue"
                                @add-data="openAddDataDialog"
                                @bind-device="openBindingDeviceDialog"
                                @edit-data="openEditDataDialog"
                                @delete-data="deleteDataBinding" />
                        </el-tab-pane>
                        <el-tab-pane label="交互" name="events">
                            <ObjectEventsTab
                                :active-object-events="activeObjectEvents"
                                :event-trigger-options="eventTriggerOptions"
                                :event-action-options="eventActionOptions"
                                :device-popover-mode-options="devicePopoverModeOptions"
                                @add-event="addObjectEvent"
                                @apply-event-edit="applyObjectEventEdit"
                                @open-code-editor="openEventCodeEditor"
                                @delete-event="deleteObjectEvent" />
                        </el-tab-pane>
                    </el-tabs>
                </section>

                <section v-else class="property-section">
                    <h2>多选对象</h2>
                    <p class="muted">已选 {{ selectedObjects.length }} 个对象</p>
                    <div class="multi-align-panel">
                        <h3>位置对齐</h3>
                        <div
                            v-for="group in alignmentGroups"
                            :key="group.axis"
                            class="multi-align-row">
                            <span class="multi-align-axis">{{ group.label }}</span>
                            <div class="multi-align-actions">
                                <el-button
                                    v-for="option in group.options"
                                    :key="option.mode"
                                    size="small"
                                    class="multi-align-button"
                                    :icon="option.icon"
                                    @click="alignSelectedObjects(group.axis, option.mode)">
                                    {{ option.label }}
                                </el-button>
                            </div>
                        </div>
                    </div>
                    <div class="selected-list">
                        <button
                            v-for="object in selectedObjects"
                            :key="object.id"
                            @click="selectObject(object.id)">
                            {{ object.name }}
                            <em>{{ object.type }}</em>
                        </button>
                    </div>
                    <el-button type="danger" :icon="Delete" @click="deleteSelected">
                        删除所选
                    </el-button>
                </section>
            </aside>
        </section>

        <el-empty v-else description="场景加载中" />
    </main>

    <JsonCodeDialog
        v-model="jsonEditorDialog.visible"
        :title="jsonEditorDialog.title"
        :description="jsonEditorDialog.description"
        :value="jsonEditorDialog.value"
        :object-only="jsonEditorDialog.objectOnly"
        :language="jsonEditorDialog.language"
        @confirm="confirmJsonCodeDialog" />

    <DataBindingEditDialog
        v-model="dataDialog.visible"
        :dialog="dataDialog"
        @confirm="confirmDataDialog" />

    <DeviceListDialog
        v-model="deviceDialog.visible"
        :dialog="deviceDialog"
        @search="searchDeviceList"
        @select-device="selectDeviceForBinding"
        @page-change="changeDevicePage"
        @confirm="confirmDeviceForBinding" />

    <DevicePropertyDialog
        v-model="propertyDialog.visible"
        :dialog="propertyDialog"
        @change-device="openDeviceListFromProperty"
        @search="searchDeviceProperties"
        @select-property="selectDeviceProperty"
        @page-change="changePropertyPage"
        @confirm="confirmDevicePropertyBinding" />

    <el-dialog
        v-model="bindingValueModeDialog.visible"
        title="选择取值类型"
        width="420px"
        append-to-body
        @closed="resetBindingValueModeDialog">
        <div class="binding-value-mode-dialog">
            <div class="binding-value-mode-property">
                {{ bindingValueModePropertyLabel }}
            </div>
            <el-radio-group
                v-model="bindingValueModeDialog.mode"
                class="binding-value-mode-options">
                <el-radio-button label="value">真实值</el-radio-button>
                <el-radio-button label="explain">解释值</el-radio-button>
            </el-radio-group>
        </div>
        <template #footer>
            <el-button @click="bindingValueModeDialog.visible = false">取消</el-button>
            <el-button type="primary" @click="confirmBindingValueModeDialog">确定</el-button>
        </template>
    </el-dialog>

    <AnimationEditDialog
        v-model="animationDialog.visible"
        :dialog="animationDialog"
        :active-object="activeObject"
        :property-options="animationPropertyOptions"
        :loop-mode-options="animationLoopModeOptions"
        :end-state-options="animationEndStateOptions"
        @confirm="confirmAnimationDialog" />
</template>

<script setup>
import {
    computed,
    defineAsyncComponent,
    nextTick,
    onBeforeUnmount,
    onMounted,
    reactive,
    ref,
    watch,
} from "vue";
import { useRouter } from "vue-router";
import { sendConfiguredRequest } from "../services/http";
import {
    RiAlignBottom as AlignBottom,
    RiAlignCenter as AlignCenter,
    RiAlignLeft as AlignLeft,
    RiAlignRight as AlignRight,
    RiAlignTop as AlignTop,
    RiAlignVertically as AlignVertically,
    RiArrowLeftLine as ArrowLeft,
    RiCheckLine as Check,
    RiDeleteBinLine as Delete,
    RiEyeLine as View,
    RiFocus3Line as Aim,
    RiUpload2Line as Upload,
} from "@remixicon/vue";
import { ElMessage, ElMessageBox } from "element-plus";
import SceneCanvas from "../components/SceneCanvas.vue";
import AnimationEditDialog from "../components/editor/dialogs/AnimationEditDialog.vue";
import DataBindingEditDialog from "../components/editor/dialogs/DataBindingEditDialog.vue";
import DeviceListDialog from "../components/editor/dialogs/DeviceListDialog.vue";
import DevicePropertyDialog from "../components/editor/dialogs/DevicePropertyDialog.vue";
import HttpsSettingsTab from "../components/editor/tabs/HttpsSettingsTab.vue";
import IconResourcesTab from "../components/editor/tabs/IconResourcesTab.vue";
import ImageResourcesTab from "../components/editor/tabs/ImageResourcesTab.vue";
import ModelResourcesTab from "../components/editor/tabs/ModelResourcesTab.vue";
import ObjectAnimationsTab from "../components/editor/tabs/ObjectAnimationsTab.vue";
import ObjectDataBindingsTab from "../components/editor/tabs/ObjectDataBindingsTab.vue";
import ObjectEventsTab from "../components/editor/tabs/ObjectEventsTab.vue";
import ObjectPropertyTab from "../components/editor/tabs/ObjectPropertyTab.vue";
import SceneSettingsTab from "../components/editor/tabs/SceneSettingsTab.vue";
import SceneTreeTab from "../components/editor/tabs/SceneTreeTab.vue";
import { data as mockBindingData } from "../mock/data";
import { treeData as mockTreeData } from "../mock/tree";
import { getProject, getSceneByProjectId, saveScene } from "../services/db";
import {
    buildSceneTree,
    cloneData,
    createId,
    findModelById,
    flattenModels,
    getDataBindingId,
    getDataBindingValueModeFromId,
    iconResources,
    imageResources,
    localModelResources,
    normalizeDataBindingValueMode,
    normalizeScene,
    primitiveResources,
} from "../utils/sceneObjects";
import {
    applyProcessedDataToSceneBindings,
    syncDataBindingFieldsForObject,
} from "../utils/httpsSceneData";

const props = defineProps({
    projectId: {
        type: String,
        required: true,
    },
});

const router = useRouter();
const JsonCodeDialog = defineAsyncComponent(() => import("../components/JsonCodeDialog.vue"));
const project = ref(null);
const sceneData = ref(null);
const selectedIds = ref([]);
const activeTab = ref("tree");
const treeKeyword = ref("");
const treeRef = ref(null);
const canvasRef = ref(null);
const fileInputRef = ref(null);
const expandedTreeNodeIds = ref([]);
const sceneSettingsTab = ref("scene");
const objectPropertyTab = ref("property");
const objectPanelSections = ref(["basic", "transform", "state", "material"]);
const dirty = ref(false);
const transformMode = ref("translate");
const httpsRequestState = reactive({
    running: false,
    lastStatus: "",
    lastAt: "",
    lastError: "",
    lastData: [],
});
const httpsJsonFieldMeta = {
    headers: {
        title: "Headers 参数",
        description: "编辑请求头 JSON。场景请求只会携带这里显式配置的请求头。",
        objectOnly: true,
        language: "json",
    },
    query: {
        title: "Query 参数",
        description: "编辑 URL Query 参数 JSON，POST 请求也会同时携带这些参数。",
        objectOnly: true,
        language: "json",
    },
    body: {
        title: "Body 参数",
        description: "编辑请求体 JSON。POST 请求会作为 body 发送，GET 请求不会发送 body。",
        objectOnly: false,
        language: "json",
    },
    processor: {
        title: "消息处理",
        description:
            "可直接编写 JavaScript，e 是接口返回的响应体本身；最终需要返回 { dataId, value }[] 数组。",
        objectOnly: false,
        language: "javascript",
    },
};
const jsonEditorDialog = reactive({
    visible: false,
    scope: "https",
    field: "",
    eventId: "",
    title: "",
    description: "",
    value: "",
    objectOnly: false,
    language: "json",
});
const dataDialog = reactive({
    visible: false,
    mode: "add",
    editingId: "",
    form: {
        displayName: "",
        propName: "",
        type: "text",
        placeholder: "",
    },
});
const deviceDialog = reactive({
    visible: false,
    dataId: "",
    deviceName: "",
    selectedDeviceId: "",
    selectedDevice: null,
    selectedIdentifier: "",
    loading: false,
    current: 1,
    size: 10,
    total: 0,
    records: [],
});
const propertyDialog = reactive({
    visible: false,
    device: null,
    selectedIdentifier: "",
    selectedProperty: null,
    propertyName: "",
    current: 1,
    size: 10,
    total: 0,
    records: [],
    allRecords: [],
});
const bindingValueModeDialog = reactive({
    visible: false,
    bindingItemId: "",
    device: null,
    property: null,
    mode: "value",
});
const animationDialog = reactive({
    visible: false,
    editingId: "",
    form: createEmptyAnimationForm(),
});
let httpsPollingTimer = null;
let httpsPollingSignature = "";
const mockDataPollingIntervalSeconds = 5;
const mockCommonDeviceInfoRecords = mockTreeData.map((item) => ({
    ...item,
    id: item.id,
    deviceId: item.deviceId || item.id,
    deviceName: item.deviceName || item.name,
    deviceNo: item.deviceNo || item.identifier || item.id,
    dataPropertyList: item.dataPropertyList,
}));
const modelGroups = ref([
    {
        id: "default_primitives",
        name: "默认模型",
        children: cloneData(primitiveResources),
    },
    {
        id: "local_glb_models",
        name: "本地模型",
        readonly: true,
        children: cloneData(localModelResources),
    },
]);
const expandedModelGroupIds = ref(["default_primitives", "local_glb_models"]);
const expandedIconGroupIds = ref(["基础标记", "安防告警", "设备设施"]);
const bindingValueModePropertyLabel = computed(() => {
    const property = bindingValueModeDialog.property;
    if (!property) return "";
    return `${property.name || property.propertyName || "-"} / ${property.identifier || "-"}`;
});
const iconShapeOptions = [
    { label: "圆形", value: "circle" },
    { label: "圆角方形", value: "rounded" },
    { label: "方形", value: "square" },
    { label: "菱形", value: "diamond" },
];
const eventTriggerOptions = [
    { label: "鼠标左键单击事件", value: "leftClick" },
    { label: "鼠标左键双击事件", value: "leftDoubleClick" },
    { label: "值变化事件", value: "valueChange" },
];
const eventActionOptions = [
    { label: "执行自定义函数", value: "customFunction" },
    { label: "设备弹窗", value: "devicePopover" },
    { label: "模型展开", value: "modelExplode" },
];
const devicePopoverModeOptions = [
    { label: "普通弹窗", value: "floating" },
    { label: "内置弹窗", value: "builtIn" },
];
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
    { label: "还原至开始值", value: "restore" },
    { label: "保持结束值", value: "keep" },
];
const alignmentGroups = [
    {
        axis: "x",
        label: "X 轴",
        options: [
            { label: "最小", mode: "min", icon: AlignLeft },
            { label: "居中", mode: "center", icon: AlignCenter },
            { label: "最大", mode: "max", icon: AlignRight },
        ],
    },
    {
        axis: "y",
        label: "Y 轴",
        options: [
            { label: "最小", mode: "min", icon: AlignBottom },
            { label: "居中", mode: "center", icon: AlignVertically },
            { label: "最大", mode: "max", icon: AlignTop },
        ],
    },
    {
        axis: "z",
        label: "Z 轴",
        options: [
            { label: "最小", mode: "min", icon: AlignLeft },
            { label: "居中", mode: "center", icon: AlignCenter },
            { label: "最大", mode: "max", icon: AlignRight },
        ],
    },
];
const selectedAnimationId = ref("");
const visibleTreeObjects = computed(() => sceneData.value?.models || []);
const treeData = computed(() => buildSceneTree(visibleTreeObjects.value));
const allSceneObjects = computed(() => flattenModels(sceneData.value?.models || []));
const iconGroups = computed(() => {
    const groups = new Map();
    iconResources.forEach((resource) => {
        const groupName = resource.category || "未分类";
        if (!groups.has(groupName)) {
            groups.set(groupName, {
                name: groupName,
                children: [],
            });
        }
        groups.get(groupName).children.push(resource);
    });
    return Array.from(groups.values());
});
const selectedObjects = computed(() => {
    return allSceneObjects.value.filter((object) => selectedIds.value.includes(object.id));
});
const activeObject = computed(() => selectedObjects.value[0] || null);
const activeDataBindings = computed(() => {
    return Array.isArray(activeObject.value?.dataBindings) ? activeObject.value.dataBindings : [];
});
const activeObjectEvents = computed(() => {
    const events = Array.isArray(activeObject.value?.events) ? activeObject.value.events : [];
    normalizeObjectEventNames(events);
    return events;
});
const activeObjectAnimations = computed(() => {
    return Array.isArray(activeObject.value?.animations) ? activeObject.value.animations : [];
});
const activeObjectParent = computed(() => {
    if (!activeObject.value?.parentId) return null;
    return findModelById(sceneData.value?.models || [], activeObject.value.parentId);
});
const activeObjectChildren = computed(() => {
    if (!activeObject.value) return [];
    return Array.isArray(activeObject.value.children) ? activeObject.value.children : [];
});
const activeObjectSourceMeta = computed(() => {
    const source = activeObject.value?.source;
    if (!source || typeof source !== "object") return [];
    return Object.entries(source).map(([key, value]) => ({
        key,
        label: sourceLabelMap[key] || key,
        value: formatMetaValue(value),
    }));
});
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
let lastShortcutPasteAt = 0;

onMounted(async () => {
    project.value = await getProject(props.projectId);
    const scene = await getSceneByProjectId(props.projectId);
    sceneData.value = scene ? normalizeScene(scene) : null;
    window.addEventListener("keydown", handleShortcut, true);
    window.addEventListener("paste", handlePasteEvent, true);
});

onBeforeUnmount(() => {
    window.removeEventListener("keydown", handleShortcut, true);
    window.removeEventListener("paste", handlePasteEvent, true);
    clearHttpsPolling();
});

watch(treeKeyword, (value) => {
    treeRef.value?.filter(value);
});

watch(
    () => activeObject.value?.id,
    () => {
        selectedAnimationId.value = activeObjectAnimations.value[0]?.id || "";
    },
);

watch(
    () => [
        sceneData.value?.httpsConfig?.enabled,
        sceneData.value?.httpsConfig?.useMockData,
        sceneData.value?.httpsConfig?.url,
        sceneData.value?.httpsConfig?.method,
        sceneData.value?.httpsConfig?.headers,
        sceneData.value?.httpsConfig?.query,
        sceneData.value?.httpsConfig?.body,
        sceneData.value?.httpsConfig?.processor,
        sceneData.value?.httpsConfig?.intervalSeconds,
    ],
    (current, previous) => {
        const enabledNow = Boolean(current?.[1] || (current?.[0] && current?.[2]));
        const wasEnabled = Boolean(previous?.[1] || (previous?.[0] && previous?.[2]));
        restartHttpsPolling({ immediate: enabledNow && !wasEnabled });
    },
);

function goHome() {
    router.push("/");
}

function getCurrentSceneSnapshot() {
    if (!canvasRef.value || !sceneData.value) return null;
    const snapshot = {
        ...canvasRef.value.getSceneSnapshot(),
        httpsConfig: cloneData(sceneData.value.httpsConfig),
    };
    sanitizeSceneDataBindings(snapshot);
    return snapshot;
}

function openPreview() {
    const snapshot = getCurrentSceneSnapshot();
    if (snapshot && typeof window !== "undefined") {
        const snapshotText = JSON.stringify(snapshot);
        const previewStorageKey = `three-placement-preview:${props.projectId}`;
        try {
            window.sessionStorage.setItem(previewStorageKey, snapshotText);
            window.localStorage.setItem(previewStorageKey, snapshotText);
        } catch (error) {
            console.warn("Failed to store preview scene snapshot", error);
        }
    }
    const previewRoute = router.resolve({
        name: "preview",
        params: { projectId: props.projectId },
    });
    const previewWindow = window.open(previewRoute.href, "_blank");
    if (previewWindow) {
        previewWindow.opener = null;
    } else {
        router.push({ name: "preview", params: { projectId: props.projectId } });
    }
}

function startDrag(event, resource) {
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData("application/x-scene-resource", JSON.stringify(resource));
}

async function addPrimitive(type) {
    await canvasRef.value?.addPrimitive(type);
    markDirty();
}

async function addResource(resource) {
    await canvasRef.value?.addObjectFromResource(resource);
    markDirty();
}

function addModelGroup() {
    const index = modelGroups.value.length + 1;
    const group = {
        id: `model_group_${Date.now()}`,
        name: `模型组 ${index}`,
        children: [],
    };
    modelGroups.value.push(group);
    expandedModelGroupIds.value = [...expandedModelGroupIds.value, group.id];
}

function addModelToGroup(groupId) {
    const group = modelGroups.value.find((item) => item.id === groupId);
    if (!group || group.readonly) return;
    const index = group.children.length + 1;
    group.children.push({
        id: `custom_model_${Date.now()}_${index}`,
        name: `新模型 ${index}`,
        type: "box",
        icon: "Cube",
    });
}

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
    expandedTreeNodeIds.value = expandedTreeNodeIds.value.filter((id) => !deletedIds.includes(id));
    selectedIds.value = selectedIds.value.filter((id) => !deletedIds.includes(id));
    markDirty();
    ElMessage.success("已删除");
}

function selectObject(id) {
    selectedIds.value = [id];
    nextTick(() => {
        treeRef.value?.setCurrentKey(id);
    });
}

function handleCanvasSelect(payload) {
    selectedIds.value = payload.selectedIds;
    nextTick(() => {
        treeRef.value?.setCurrentKey(selectedIds.value[0] || null);
    });
}

function alignSelectedObjects(axis, mode) {
    if (selectedObjects.value.length < 2) return;
    const values = selectedObjects.value.map((object) => Number(object.position?.[axis] || 0));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const target =
        mode === "min"
            ? min
            : mode === "max"
              ? max
              : roundNumber((min + max) / 2);

    selectedObjects.value.forEach((object) => {
        const nextObject = cloneData(object);
        nextObject.position = {
            ...(nextObject.position || { x: 0, y: 0, z: 0 }),
            [axis]: target,
        };
        canvasRef.value?.updateSceneObject(nextObject);
    });
    markDirty();
}

function roundNumber(value) {
    return Math.round(Number(value || 0) * 1000) / 1000;
}

function handleSceneChange(payload) {
    const currentHttpsConfig = sceneData.value?.httpsConfig;
    sceneData.value = {
        ...payload.scene,
        httpsConfig: currentHttpsConfig ? cloneData(currentHttpsConfig) : payload.scene.httpsConfig,
    };
    dirty.value = true;
}

function filterTreeNode(keyword, node) {
    if (!keyword) return true;
    return node.label?.toLowerCase().includes(keyword.toLowerCase());
}

function formatMetaValue(value) {
    if (value === null || value === undefined || value === "") return "无";
    if (typeof value === "boolean") return value ? "是" : "否";
    if (typeof value === "number") return String(value);
    if (Array.isArray(value)) {
        if (!value.length) return "无";
        if (value.every((item) => typeof item !== "object")) return value.join(", ");
        return `${value.length} 项`;
    }
    if (typeof value === "object") {
        const entries = Object.entries(value);
        if (["x", "y", "z"].every((key) => Object.prototype.hasOwnProperty.call(value, key))) {
            return entries.map(([key, item]) => `${key}: ${item}`).join(", ");
        }
        return `${entries.length} 项`;
    }
    return String(value);
}

function createEmptyAnimationForm() {
    return {
        id: "",
        name: "",
        enabled: true,
        targetId: "self",
        loopMode: "normal",
        loopCount: 1,
        speed: 1,
        endState: "restore",
        segments: [],
    };
}

function ensureActiveObjectAnimations() {
    if (!activeObject.value) return [];
    if (!Array.isArray(activeObject.value.animations)) {
        activeObject.value.animations = [];
    }
    return activeObject.value.animations;
}

function createDefaultAnimation() {
    const animations = ensureActiveObjectAnimations();
    const index = animations.length + 1;
    const startX = Number(activeObject.value?.position?.x || 0);
    return {
        id: createId("animation"),
        name: `动画${index}`,
        enabled: true,
        targetId: "self",
        loopMode: "normal",
        loopCount: 1,
        speed: 1,
        endState: "restore",
        segments: [
            {
                id: createId("segment"),
                startTime: 0,
                endTime: 1,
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
    };
}

function addObjectAnimation() {
    const animations = ensureActiveObjectAnimations();
    const animation = createDefaultAnimation();
    animations.push(animation);
    selectedAnimationId.value = animation.id;
    applyObjectEdit();
    openAnimationDialog(animation);
}

function duplicateObjectAnimation() {
    const animations = ensureActiveObjectAnimations();
    if (!animations.length) return;
    const source =
        animations.find((animation) => animation.id === selectedAnimationId.value) ||
        animations[animations.length - 1];
    const duplicate = normalizeAnimationForm({
        ...cloneData(source),
        id: createId("animation"),
        name: `${source.name || "动画"} 副本`,
    });
    animations.push(duplicate);
    selectedAnimationId.value = duplicate.id;
    applyObjectEdit();
}

function selectObjectAnimation(animation) {
    selectedAnimationId.value = animation.id;
}

function toggleObjectAnimation(animation, enabled) {
    animation.enabled = Boolean(enabled);
    selectedAnimationId.value = animation.id;
    applyObjectEdit();
}

function openAnimationDialog(animation) {
    if (!animation) return;
    selectedAnimationId.value = animation.id;
    animationDialog.editingId = animation.id;
    animationDialog.form = normalizeAnimationForm(cloneData(animation));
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
    animations.splice(index, 1);
    if (selectedAnimationId.value === animation.id) {
        selectedAnimationId.value = animations[0]?.id || "";
    }
    applyObjectEdit();
}

function confirmAnimationDialog() {
    const animations = ensureActiveObjectAnimations();
    const payload = normalizeAnimationForm(animationDialog.form);
    if (!payload.name.trim()) {
        ElMessage.warning("请填写动画名称");
        return;
    }
    if (!payload.segments.length) {
        ElMessage.warning("请至少配置一个时间段");
        return;
    }
    const invalidSegment = payload.segments.find(
        (segment) => Number(segment.endTime) <= Number(segment.startTime),
    );
    if (invalidSegment) {
        ElMessage.warning("时间段结束时间必须大于开始时间");
        return;
    }
    const invalidProperty = payload.segments.some((segment) =>
        segment.properties.some((property) => !property.property),
    );
    if (invalidProperty) {
        ElMessage.warning("请选择动画属性");
        return;
    }

    const index = animations.findIndex((item) => item.id === animationDialog.editingId);
    if (index >= 0) {
        animations.splice(index, 1, payload);
    } else {
        animations.push(payload);
    }
    selectedAnimationId.value = payload.id;
    animationDialog.visible = false;
    applyObjectEdit();
}

function normalizeAnimationForm(animation = {}) {
    const segments = Array.isArray(animation.segments) ? animation.segments : [];
    const normalizedSegments = segments.map((segment) => ({
        id: segment.id || createId("segment"),
        startTime: Number(segment.startTime) || 0,
        endTime: Math.max(Number(segment.endTime) || 1, Number(segment.startTime) || 0),
        properties: normalizeAnimationProperties(segment.properties),
    }));
    return {
        id: animation.id || createId("animation"),
        name: animation.name || "动画1",
        enabled: animation.enabled !== false,
        targetId: animation.targetId || "self",
        loopMode: ["normal", "alternate"].includes(animation.loopMode)
            ? animation.loopMode
            : "normal",
        loopCount: Math.max(Number(animation.loopCount) || 0, 0),
        speed: Math.max(Number(animation.speed) || 1, 0.1),
        endState: animation.endState === "keep" ? "keep" : "restore",
        segments: normalizedSegments.length
            ? normalizedSegments
            : createDefaultAnimation().segments,
    };
}

function normalizeAnimationProperties(properties) {
    const list = Array.isArray(properties) ? properties : [];
    const normalized = list.map((property) => ({
        id: property.id || createId("property"),
        property: property.property || "position.x",
        startValue: Number(property.startValue) || 0,
        endValue: Number(property.endValue) || 0,
    }));
    return normalized.length
        ? normalized
        : [
              {
                  id: createId("property"),
                  property: "position.x",
                  startValue: 0,
                  endValue: 1,
              },
          ];
}

function defaultObjectEventCode() {
    return `console.log("对象点击事件", context)`;
}

function normalizeObjectEventNames(events = []) {
    events.forEach((eventItem, index) => {
        eventItem.name = `事件${index + 1}`;
        if (eventItem.actionType === "devicePopover") {
            eventItem.popoverMode = ["floating", "builtIn"].includes(eventItem.popoverMode)
                ? eventItem.popoverMode
                : "floating";
        }
        if (eventItem.actionType === "modelExplode") {
            eventItem.explodeConfig = normalizeExplodeConfig(eventItem.explodeConfig);
        }
    });
}

function normalizeExplodeConfig(config = {}) {
    const next = config && typeof config === "object" && !Array.isArray(config) ? config : {};
    return {
        targetIds: typeof next.targetIds === "string" ? next.targetIds : "",
        targets: Array.isArray(next.targets) ? next.targets : [],
        direction: ["up", "down", "both", "custom"].includes(next.direction)
            ? next.direction
            : "up",
        spacing: Number.isFinite(Number(next.spacing)) ? Number(next.spacing) : 2,
        duration: Number.isFinite(Number(next.duration)) ? Number(next.duration) : 800,
        easing: next.easing || "linear",
        toggle: next.toggle !== false,
        offset: {
            x: Number(next.offset?.x) || 0,
            y: Number(next.offset?.y) || 0,
            z: Number(next.offset?.z) || 0,
        },
    };
}

function createDefaultObjectEvent(index = 0) {
    return {
        id: createId("event"),
        name: `事件${index + 1}`,
        triggerType: "leftClick",
        actionType: "customFunction",
        code: defaultObjectEventCode(),
    };
}

function ensureActiveObjectEvents() {
    if (!activeObject.value) return [];
    if (!Array.isArray(activeObject.value.events)) {
        activeObject.value.events = [];
    }
    normalizeObjectEventNames(activeObject.value.events);
    return activeObject.value.events;
}

function addObjectEvent() {
    const events = ensureActiveObjectEvents();
    events.push(createDefaultObjectEvent(events.length));
    normalizeObjectEventNames(events);
    applyObjectEdit();
}

function applyObjectEventEdit() {
    normalizeObjectEventNames(ensureActiveObjectEvents());
    applyObjectEdit();
}

function deleteObjectEvent(eventItem) {
    const events = ensureActiveObjectEvents();
    const index = events.findIndex((item) => item.id === eventItem.id);
    if (index === -1) return;
    events.splice(index, 1);
    normalizeObjectEventNames(events);
    applyObjectEdit();
}

function openEventCodeEditor(eventItem) {
    jsonEditorDialog.scope = "event";
    jsonEditorDialog.field = "code";
    jsonEditorDialog.eventId = eventItem.id;
    jsonEditorDialog.title = "事件代码";
    jsonEditorDialog.description =
        "编写当前事件执行的 JavaScript。可直接写函数体，context 中包含 object、object3d、event、scene、camera、controls、BABYLON 和 het3d；值变化事件的变化明细在 context.trigger.changes。";
    jsonEditorDialog.value = eventItem.code || defaultObjectEventCode();
    jsonEditorDialog.objectOnly = false;
    jsonEditorDialog.language = "javascript";
    jsonEditorDialog.visible = true;
}

function resetDataDialogForm() {
    dataDialog.form.displayName = "";
    dataDialog.form.propName = "";
    dataDialog.form.type = "text";
    dataDialog.form.placeholder = "";
}

function ensureActiveDataBindings() {
    if (!activeObject.value) return [];
    if (!Array.isArray(activeObject.value.dataBindings)) {
        activeObject.value.dataBindings = [];
    }
    return activeObject.value.dataBindings;
}

function openAddDataDialog() {
    dataDialog.mode = "add";
    dataDialog.editingId = "";
    resetDataDialogForm();
    dataDialog.visible = true;
}

function openEditDataDialog(item) {
    dataDialog.mode = "edit";
    dataDialog.editingId = item.id;
    dataDialog.form.displayName = item.displayName || "";
    dataDialog.form.propName = item.propName || "";
    dataDialog.form.type = "text";
    dataDialog.form.placeholder = "";
    dataDialog.visible = true;
}

function confirmDataDialog() {
    const displayName = dataDialog.form.displayName.trim();
    const propName = dataDialog.form.propName.trim();
    if (!propName) {
        ElMessage.warning("请填写属性名");
        return;
    }
    if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(propName)) {
        ElMessage.warning("属性名需以字母开头，只能包含英文、数字、下划线或短横线");
        return;
    }

    const bindings = ensureActiveDataBindings();
    const duplicate = bindings.some(
        (item) => item.propName === propName && item.id !== dataDialog.editingId,
    );
    if (duplicate) {
        ElMessage.warning("属性名不能重复");
        return;
    }

    const payload = {
        id: dataDialog.editingId || createId("data"),
        displayName,
        propName,
        type: "text",
        placeholder: "",
        value:
            dataDialog.mode === "edit"
                ? (bindings.find((item) => item.id === dataDialog.editingId)?.value ?? "")
                : "",
        binding:
            dataDialog.mode === "edit"
                ? (bindings.find((item) => item.id === dataDialog.editingId)?.binding ?? null)
                : null,
    };

    const index = bindings.findIndex((item) => item.id === dataDialog.editingId);
    const previousPropName = index >= 0 ? bindings[index]?.propName : "";
    if (index >= 0) {
        bindings.splice(index, 1, payload);
    } else {
        bindings.push(payload);
    }
    syncActiveObjectDataFields([previousPropName]);
    dataDialog.visible = false;
    applyObjectEdit();
}

async function deleteDataBinding(item) {
    const label = String(item.displayName || "").trim() || item.propName || "该数据";
    try {
        await ElMessageBox.confirm(`确定删除「${label}」吗？`, "删除确认", {
            confirmButtonText: "删除",
            cancelButtonText: "取消",
            type: "warning",
            confirmButtonClass: "el-button--danger",
        });
    } catch {
        return;
    }
    const bindings = ensureActiveDataBindings();
    const index = bindings.findIndex((binding) => binding.id === item.id);
    if (index === -1) return;
    const previousPropName = bindings[index]?.propName;
    bindings.splice(index, 1);
    syncActiveObjectDataFields([previousPropName]);
    applyObjectEdit();
}

function openBindingDeviceDialog(item) {
    deviceDialog.dataId = item.id;
    deviceDialog.current = 1;
    const binding = getExistingPropertyBinding(item);
    deviceDialog.selectedDeviceId = binding?.deviceId || "";
    deviceDialog.selectedDevice = createDeviceFromBinding(binding);
    deviceDialog.selectedIdentifier = binding?.identifier || "";
    propertyDialog.visible = false;
    resetPropertyDialog();
    deviceDialog.visible = true;
    loadDeviceList();
}

function formatDataBindingValue(item) {
    const value = item?.value;
    const binding = getExistingPropertyBinding(item);
    if ((value === null || value === undefined || value === "") && binding) {
        const deviceName = binding.deviceName || binding.deviceNo || binding.deviceId || "-";
        const propertyName = binding.propertyName || binding.identifier || "-";
        return `${deviceName} / ${propertyName}`;
    }
    if (value === null || value === undefined || value === "") return "-";
    if (typeof value === "boolean") return value ? "开" : "关";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
}

function getActiveDataBindingById(id) {
    return ensureActiveDataBindings().find((item) => item.id === id) || null;
}

function getExistingPropertyBinding(item) {
    if (item?.binding?.deviceId && item?.binding?.identifier) {
        const binding = createMinimalBindingFromStoredBinding(item.binding);
        const valueMode =
            normalizeDataBindingValueMode(binding.valueMode) ||
            getDataBindingValueModeFromId(item.id);
        if (valueMode) binding.valueMode = valueMode;
        return binding;
    }
    return null;
}

function createMinimalBindingFromStoredBinding(binding) {
    return {
        deviceId: binding.deviceId,
        deviceName: binding.deviceName,
        deviceNo: binding.deviceNo,
        identifier: binding.identifier,
        propertyId: binding.propertyId,
        propertyName: binding.propertyName,
        valueMode: normalizeDataBindingValueMode(binding.valueMode),
    };
}

function createDeviceFromBinding(binding) {
    if (!binding?.deviceId) return null;
    const propertyList = binding.identifier
        ? [
              {
                  id: binding.propertyId || binding.identifier,
                  name: binding.propertyName || binding.identifier,
                  identifier: binding.identifier,
              },
          ]
        : [];
    return normalizeDeviceRecord({
        id: binding.deviceId,
        deviceId: binding.deviceId,
        deviceName: binding.deviceName,
        deviceNo: binding.deviceNo,
        dataPropertyList: propertyList,
    });
}

function resetPropertyDialog() {
    propertyDialog.device = null;
    propertyDialog.selectedIdentifier = "";
    propertyDialog.selectedProperty = null;
    propertyDialog.propertyName = "";
    propertyDialog.current = 1;
    propertyDialog.total = 0;
    propertyDialog.records = [];
    propertyDialog.allRecords = [];
}

function normalizeDeviceRecord(record = {}) {
    return {
        ...record,
        id: record.id || record.deviceId || record.deviceNo || createId("device"),
        deviceName: record.deviceName || record.name || record.alias || "-",
        deviceNo: record.deviceNo || record.code || record.sn || "-",
    };
}

function normalizeDevicePropertyList(device = {}) {
    const list = Array.isArray(device.dataPropertyList)
        ? device.dataPropertyList
        : Array.isArray(device.properties)
          ? device.properties
          : [];
    return list
        .map((item, index) => ({
            ...item,
            id: item.id || item.identifier || `property_${index}`,
            name: item.name || item.propertyName || "-",
            identifier: item.identifier || item.code || "",
        }))
        .filter((item) => item.identifier);
}

function openPropertyDialogForDevice(device, selectedIdentifier = "") {
    propertyDialog.device = device;
    propertyDialog.selectedIdentifier = selectedIdentifier || "";
    propertyDialog.propertyName = "";
    propertyDialog.current = 1;
    propertyDialog.allRecords = normalizeDevicePropertyList(device);
    propertyDialog.selectedProperty =
        propertyDialog.allRecords.find((item) => item.identifier === selectedIdentifier) || null;
    syncPropertyRecords({ focusSelected: true });
    propertyDialog.visible = true;
}

function getFilteredPropertyRecords() {
    const keyword = propertyDialog.propertyName.trim().toLowerCase();
    if (!keyword) return propertyDialog.allRecords;
    return propertyDialog.allRecords.filter((item) =>
        String(item.name || "")
            .toLowerCase()
            .includes(keyword),
    );
}

function syncPropertyRecords({ resetPage = false, focusSelected = false } = {}) {
    const records = getFilteredPropertyRecords();
    propertyDialog.total = records.length;
    if (resetPage) propertyDialog.current = 1;
    if (focusSelected && propertyDialog.selectedIdentifier) {
        const selectedIndex = records.findIndex(
            (item) => item.identifier === propertyDialog.selectedIdentifier,
        );
        if (selectedIndex >= 0) {
            propertyDialog.current = Math.floor(selectedIndex / propertyDialog.size) + 1;
        }
    }

    const maxPage = Math.max(Math.ceil(records.length / propertyDialog.size), 1);
    propertyDialog.current = Math.min(Math.max(propertyDialog.current, 1), maxPage);
    const start = (propertyDialog.current - 1) * propertyDialog.size;
    propertyDialog.records = records.slice(start, start + propertyDialog.size);
}

function searchDeviceProperties() {
    syncPropertyRecords({ resetPage: true });
}

function changePropertyPage(page) {
    propertyDialog.current = page;
    syncPropertyRecords();
}

function openDeviceListFromProperty() {
    deviceDialog.selectedDeviceId = propertyDialog.device?.id || "";
    deviceDialog.selectedDevice = propertyDialog.device || null;
    deviceDialog.selectedIdentifier = propertyDialog.selectedIdentifier || "";
    propertyDialog.visible = false;
    deviceDialog.visible = true;
    loadDeviceList();
}

function resolveMockDevicePage({ current, size, deviceName = "" } = {}) {
    const pageSize = Math.max(Number(size) || 10, 1);
    const keyword = String(deviceName || "")
        .trim()
        .toLowerCase();
    const records = keyword
        ? mockCommonDeviceInfoRecords.filter((device) =>
              [device.deviceName, device.deviceNo, device.name, device.code]
                  .filter(Boolean)
                  .some((value) => String(value).toLowerCase().includes(keyword)),
          )
        : mockCommonDeviceInfoRecords;
    const total = records.length;
    const maxPage = Math.max(Math.ceil(total / pageSize), 1);
    const pageNumber = Math.min(Math.max(Number(current) || 1, 1), maxPage);
    const start = (pageNumber - 1) * pageSize;

    return {
        records: records.slice(start, start + pageSize).map(normalizeDeviceRecord),
        total,
        current: pageNumber,
        size: pageSize,
    };
}

async function loadDeviceList() {
    if (deviceDialog.loading) return;
    deviceDialog.loading = true;
    try {
        const page = resolveMockDevicePage({
            current: deviceDialog.current,
            size: deviceDialog.size,
            deviceName: deviceDialog.deviceName,
        });
        deviceDialog.records = page.records;
        deviceDialog.total = page.total;
        deviceDialog.current = page.current;
        deviceDialog.size = page.size;
        syncSelectedDeviceFromCurrentPage();
    } catch (error) {
        deviceDialog.records = [];
        deviceDialog.total = 0;
        ElMessage.error(error.message || "设备列表加载失败");
    } finally {
        deviceDialog.loading = false;
    }
}

function searchDeviceList() {
    deviceDialog.current = 1;
    loadDeviceList();
}

function changeDevicePage(page) {
    deviceDialog.current = page;
    loadDeviceList();
}

function selectDeviceForBinding(device) {
    deviceDialog.selectedDeviceId = device.id;
    deviceDialog.selectedDevice = device;
    const binding = getExistingPropertyBinding(getActiveDataBindingById(deviceDialog.dataId));
    deviceDialog.selectedIdentifier = binding?.deviceId === device.id ? binding.identifier : "";
}

function syncSelectedDeviceFromCurrentPage() {
    if (!deviceDialog.selectedDeviceId) return;
    const matchedDevice = deviceDialog.records.find(
        (device) => device.id === deviceDialog.selectedDeviceId,
    );
    if (matchedDevice) {
        deviceDialog.selectedDevice = matchedDevice;
    }
}

function confirmDeviceForBinding() {
    if (!deviceDialog.selectedDevice) {
        ElMessage.warning("请选择设备");
        return;
    }
    deviceDialog.visible = false;
    openPropertyDialogForDevice(deviceDialog.selectedDevice, deviceDialog.selectedIdentifier);
}

function selectDeviceProperty(property) {
    if (!activeObject.value || !propertyDialog.device) return;
    propertyDialog.selectedIdentifier = property.identifier;
    propertyDialog.selectedProperty = property;
}

function hasPropertyValuesConfig(property) {
    if (!Object.prototype.hasOwnProperty.call(property || {}, "valuesConfig")) return false;
    return hasMeaningfulValuesConfig(property.valuesConfig);
}

function hasMeaningfulValuesConfig(value) {
    if (value === null || value === undefined) return false;
    if (typeof value === "string") {
        const text = value.trim();
        if (!text) return false;
        try {
            return hasMeaningfulValuesConfig(JSON.parse(text));
        } catch {
            return true;
        }
    }
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    return true;
}

function confirmDevicePropertyBinding() {
    if (!activeObject.value || !propertyDialog.device) return;
    const property =
        propertyDialog.selectedProperty ||
        propertyDialog.allRecords.find(
            (item) => item.identifier === propertyDialog.selectedIdentifier,
        );
    if (!property?.identifier) {
        ElMessage.warning("请选择属性");
        return;
    }
    if (hasPropertyValuesConfig(property)) {
        openBindingValueModeDialog(property);
        return;
    }
    applyDevicePropertyBinding(propertyDialog.device, property);
}

function openBindingValueModeDialog(property) {
    const binding = getExistingPropertyBinding(getActiveDataBindingById(deviceDialog.dataId));
    bindingValueModeDialog.bindingItemId = deviceDialog.dataId;
    bindingValueModeDialog.device = propertyDialog.device;
    bindingValueModeDialog.property = property;
    bindingValueModeDialog.mode = normalizeDataBindingValueMode(binding?.valueMode) || "value";
    propertyDialog.visible = false;
    bindingValueModeDialog.visible = true;
}

function confirmBindingValueModeDialog() {
    const mode = normalizeDataBindingValueMode(bindingValueModeDialog.mode) || "value";
    if (!bindingValueModeDialog.device || !bindingValueModeDialog.property) return;
    applyDevicePropertyBinding(
        bindingValueModeDialog.device,
        bindingValueModeDialog.property,
        mode,
        bindingValueModeDialog.bindingItemId,
    );
}

function resetBindingValueModeDialog() {
    bindingValueModeDialog.bindingItemId = "";
    bindingValueModeDialog.device = null;
    bindingValueModeDialog.property = null;
    bindingValueModeDialog.mode = "value";
}

function applyDevicePropertyBinding(
    device,
    property,
    valueMode = "",
    bindingItemId = deviceDialog.dataId,
) {
    const bindingItem = getActiveDataBindingById(bindingItemId);
    if (!bindingItem) return;
    bindingItem.binding = createMinimalPropertyBinding(device, property, valueMode);
    const nextBindingId = getDataBindingId(bindingItem.binding);
    const duplicate = ensureActiveDataBindings().some(
        (item) => item !== bindingItem && item.id === nextBindingId,
    );
    if (duplicate) {
        ElMessage.warning("该数据绑定已存在");
        return;
    }
    if (nextBindingId) {
        bindingItem.id = nextBindingId;
    }
    syncActiveObjectDataFields();
    propertyDialog.visible = false;
    bindingValueModeDialog.visible = false;
    applyObjectEdit();
}

function createMinimalPropertyBinding(device, property, valueMode = "") {
    const binding = {
        deviceId: device.id,
        deviceName: device.deviceName,
        deviceNo: device.deviceNo,
        identifier: property.identifier,
        propertyId: property.id,
        propertyName: property.name,
    };
    const normalizedValueMode = normalizeDataBindingValueMode(valueMode);
    if (normalizedValueMode) {
        binding.valueMode = normalizedValueMode;
    }
    return binding;
}

function sanitizeDataBindingItem(item) {
    if (!item?.binding) return;
    const valueMode =
        normalizeDataBindingValueMode(item.binding.valueMode) ||
        getDataBindingValueModeFromId(item.id);
    item.binding = {
        deviceId: item.binding.deviceId,
        deviceName: item.binding.deviceName,
        deviceNo: item.binding.deviceNo,
        identifier: item.binding.identifier,
        propertyId: item.binding.propertyId,
        propertyName: item.binding.propertyName,
    };
    if (valueMode) {
        item.binding.valueMode = valueMode;
    }
    const bindingId = getDataBindingId(item.binding);
    if (bindingId) {
        item.id = bindingId;
    }
}

function sanitizeObjectDataBindings(object = activeObject.value) {
    if (!object) return;
    if (Array.isArray(object.dataBindings)) {
        object.dataBindings.forEach(sanitizeDataBindingItem);
    }
    delete object.dataIds;
}

function sanitizeSceneDataBindings(scene) {
    flattenModels(scene?.models || []).forEach(sanitizeObjectDataBindings);
}

function syncActiveObjectDataFields(previousPropNames = []) {
    if (!activeObject.value) return;
    sanitizeObjectDataBindings(activeObject.value);
    syncDataBindingFieldsForObject(activeObject.value, previousPropNames);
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

function applyHttpsConfig(value) {
    normalizeHttpsConfig();
    markDirty();
    restartHttpsPolling({ immediate: value === true });
}

function normalizeHttpsConfig() {
    if (!sceneData.value) return null;
    const config = sceneData.value.httpsConfig || {};
    config.enabled = Boolean(config.enabled);
    config.useMockData = Boolean(config.useMockData);
    config.method = ["GET", "POST"].includes(String(config.method).toUpperCase())
        ? String(config.method).toUpperCase()
        : "GET";
    config.url = String(config.url || "").trim();
    config.headers = normalizeHttpsJsonText(config.headers);
    config.query = normalizeHttpsJsonText(config.query);
    config.body = normalizeHttpsJsonText(config.body);
    config.processor = normalizeHttpsProcessorText(config.processor);
    config.intervalSeconds = Math.max(Number(config.intervalSeconds) || 10, 1);
    sceneData.value.httpsConfig = config;
    return config;
}

function getMockDataRandomOffset() {
    return Math.floor(Math.random() * 100) + 1;
}

function createMockBindingData() {
    return mockBindingData
        .filter((item) => item?.dataId && Object.prototype.hasOwnProperty.call(item, "value"))
        .map((item) => {
            const numericValue = Number(item.value);
            const value = Number.isNaN(numericValue)
                ? item.value
                : numericValue + getMockDataRandomOffset();

            return {
                dataId: `${item.dataId}-${item.dataId}`,
                value,
            };
        });
}

function normalizeHttpsJsonText(value) {
    return typeof value === "string" ? value : JSON.stringify(value || {}, null, 2);
}

function defaultHttpsProcessor() {
    return `function handleMessage(e) {
    return Array.isArray(e) ? e
        .filter((item) => item?.dataId && Object.prototype.hasOwnProperty.call(item, "value"))
        .map((item) => ({
            dataId: String(item.dataId),
            value: item.value,
        })) : []
}`;
}

function isStandaloneHttpsProcessorFunctionSource(value) {
    const source = String(value || "").trim();
    return (
        /^(async\s+)?function\b/.test(source) ||
        /^(async\s+)?\(?\s*[\w$,\s{}[\]]+\s*\)?\s*=>/.test(source)
    );
}

function normalizeHttpsProcessorText(value) {
    const source = String(value || "").trim();
    if (!source) return defaultHttpsProcessor();
    return source;
}

function parseHttpsJsonText(jsonText, label, options = {}) {
    const raw = String(jsonText || "").trim();
    if (!raw) return { ok: true, value: {} };
    try {
        const value = JSON.parse(raw);
        if (options.objectOnly && (!value || typeof value !== "object" || Array.isArray(value))) {
            return { ok: false, value: null, message: `${label} 需要是 JSON 对象` };
        }
        return { ok: true, value };
    } catch (error) {
        return { ok: false, value: null, message: `${label} JSON 错误：${error.message}` };
    }
}

function openHttpsJsonEditor(field) {
    const meta = httpsJsonFieldMeta[field];
    if (!meta) return;
    const config = normalizeHttpsConfig();
    jsonEditorDialog.scope = "https";
    jsonEditorDialog.field = field;
    jsonEditorDialog.eventId = "";
    jsonEditorDialog.title = meta.title;
    jsonEditorDialog.description = meta.description;
    jsonEditorDialog.value =
        config?.[field] || (meta.language === "javascript" ? defaultHttpsProcessor() : "{}");
    jsonEditorDialog.objectOnly = meta.objectOnly;
    jsonEditorDialog.language = meta.language || "json";
    jsonEditorDialog.visible = true;
}

function confirmJsonCodeDialog(value) {
    if (jsonEditorDialog.scope === "event") {
        confirmEventCodeEditor(value);
        return;
    }
    confirmHttpsJsonEditor(value);
}

function confirmHttpsJsonEditor(value) {
    if (!sceneData.value?.httpsConfig || !jsonEditorDialog.field) return;
    sceneData.value.httpsConfig[jsonEditorDialog.field] = value;
    applyHttpsConfig();
}

function confirmEventCodeEditor(value) {
    const eventItem = ensureActiveObjectEvents().find(
        (item) => item.id === jsonEditorDialog.eventId,
    );
    if (!eventItem) return;
    eventItem.code = value;
    applyObjectEdit();
}

function clearHttpsPolling() {
    if (httpsPollingTimer) {
        clearInterval(httpsPollingTimer);
        httpsPollingTimer = null;
    }
}

function getHttpsPollingSignature(config) {
    if (!config) return "";
    return JSON.stringify({
        enabled: Boolean(config.enabled),
        useMockData: Boolean(config.useMockData),
        url: config.url,
        method: config.method,
        headers: config.headers,
        query: config.query,
        body: config.body,
        processor: config.processor,
        intervalSeconds: config.intervalSeconds,
    });
}

function restartHttpsPolling({ immediate = false } = {}) {
    const config = normalizeHttpsConfig();
    const signature = getHttpsPollingSignature(config);
    if (!config?.useMockData && (!config?.enabled || !config.url)) {
        clearHttpsPolling();
        httpsPollingSignature = signature;
        return;
    }

    if (httpsPollingTimer && signature === httpsPollingSignature) {
        if (immediate) runHttpsRequest();
        return;
    }

    clearHttpsPolling();
    httpsPollingSignature = signature;
    const intervalSeconds = config.useMockData
        ? mockDataPollingIntervalSeconds
        : config.intervalSeconds;
    httpsPollingTimer = setInterval(() => {
        runHttpsRequest();
    }, intervalSeconds * 1000);
    if (immediate) {
        runHttpsRequest();
    }
}

function parseHttpsJsonField(jsonText, label, manual = false, options = {}) {
    const result = parseHttpsJsonText(jsonText, label, options);
    if (!result.ok) {
        setHttpsRequestStatus(result.message, result.message);
        if (manual) ElMessage.warning(result.message);
    }
    return result;
}

function setHttpsRequestStatus(status, error = "") {
    httpsRequestState.lastStatus = status;
    httpsRequestState.lastError = error;
    httpsRequestState.lastAt = new Date().toLocaleString();
}

async function runHttpsResponseProcessor(responseData, processorCode) {
    const code = normalizeHttpsProcessorText(processorCode);
    const handler = createHttpsResponseProcessorRunner(code);
    const result = await handler(responseData);
    if (!Array.isArray(result)) {
        throw new Error("消息处理必须 return 一个数组");
    }
    return result;
}

function tryCreateStandaloneHttpsProcessorHandler(source) {
    if (!isStandaloneHttpsProcessorFunctionSource(source)) return null;
    try {
        const handler = new Function("console", `return (${source});`)(console);
        return typeof handler === "function" ? handler : null;
    } catch {
        return null;
    }
}

function createHttpsResponseProcessorRunner(source) {
    const standaloneHandler = tryCreateStandaloneHttpsProcessorHandler(source);
    if (standaloneHandler) return standaloneHandler;

    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    const runner = new AsyncFunction(
        "e",
        "responseData",
        "console",
        `"use strict";
${source}
if (typeof handleMessage === "function") {
    return await handleMessage(e);
}`,
    );
    return (responseData) => runner(responseData, responseData, console);
}

function hasRequestValue(value) {
    if (value === undefined) return false;
    if (value === null) return true;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    if (typeof value === "string") return value.length > 0;
    return true;
}

async function runHttpsRequest({ manual = false } = {}) {
    if (httpsRequestState.running && !manual) return;
    const config = normalizeHttpsConfig();
    if (!config?.useMockData && !config?.url) {
        if (manual) ElMessage.warning("请先填写请求地址");
        return;
    }

    if (config.useMockData) {
        httpsRequestState.running = true;
        try {
            const processedData = createMockBindingData();
            console.log("Mock binding data", processedData);
            const bindingChanges = applyProcessedDataToSceneBindings(sceneData.value, processedData);
            syncChangedBindingObjectsToCanvas(bindingChanges);
            httpsRequestState.lastData = processedData;
            const bindingStatus = bindingChanges.length
                ? `，更新 ${bindingChanges.length} 个绑定值`
                : "";
            setHttpsRequestStatus(
                `Mock 数据更新成功，获取 ${processedData.length} 条数据${bindingStatus}`,
            );
        } catch (error) {
            const message = error.message;
            setHttpsRequestStatus(message, message);
            if (manual) ElMessage.error(message);
        } finally {
            httpsRequestState.running = false;
        }
        return;
    }

    const headersResult = parseHttpsJsonField(config.headers, "Headers 参数", manual, {
        objectOnly: true,
    });
    if (!headersResult.ok) return;
    const queryResult = parseHttpsJsonField(config.query, "Query 参数", manual, {
        objectOnly: true,
    });
    if (!queryResult.ok) return;
    const bodyResult = parseHttpsJsonField(config.body, "Body 参数", manual);
    if (!bodyResult.ok) return;

    httpsRequestState.running = true;
    try {
        const method = config.method === "POST" ? "POST" : "GET";
        const requestOptions = {
            method,
            url: config.url,
            timeout: 10000,
        };
        if (hasRequestValue(headersResult.value)) {
            requestOptions.headers = headersResult.value;
        }
        if (hasRequestValue(queryResult.value)) {
            requestOptions.query = queryResult.value;
        }
        if (hasRequestValue(bodyResult.value)) {
            requestOptions.body = bodyResult.value;
        }
        const responseData = await sendConfiguredRequest(requestOptions);
        const processedData = await runHttpsResponseProcessor(responseData, config.processor);
        const bindingChanges = applyProcessedDataToSceneBindings(sceneData.value, processedData);
        syncChangedBindingObjectsToCanvas(bindingChanges);
        httpsRequestState.lastData = processedData;
        const bindingStatus = bindingChanges.length
            ? `，更新 ${bindingChanges.length} 个绑定值`
            : "";
        setHttpsRequestStatus(
            `${method} 请求成功，获取 ${processedData.length} 条数据${bindingStatus}`,
        );
    } catch (error) {
        const message = error.response
            ? `${config.method} ${error.response.status}`
            : error.message;
        setHttpsRequestStatus(message, message);
        if (manual) ElMessage.error(message);
    } finally {
        httpsRequestState.running = false;
    }
}

function syncChangedBindingObjectsToCanvas(changes = []) {
    const objectIds = Array.from(new Set(changes.map((change) => change.objectId).filter(Boolean)));
    objectIds.forEach((objectId) => {
        const objectData = findModelById(sceneData.value?.models || [], objectId);
        if (objectData) canvasRef.value?.updateSceneObject(cloneData(objectData));
    });
}

function resetCamera() {
    canvasRef.value?.resetCamera();
    const snapshot = canvasRef.value?.getSceneSnapshot();
    if (snapshot) sceneData.value = snapshot;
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

function deleteSelected() {
    canvasRef.value?.deleteSelected();
    selectedIds.value = [];
    markDirty();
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
    if (target?.closest) return target;
    return target?.parentElement || null;
}

function isCanvasShortcutTarget(target) {
    const targetElement = getShortcutElement(target);
    const activeElement =
        typeof document === "undefined" ? null : getShortcutElement(document.activeElement);
    return Boolean(
        targetElement?.closest?.(".scene-canvas") || activeElement?.closest?.(".scene-canvas"),
    );
}

function isShortcutKey(event, value) {
    const key = String(value || "").toLowerCase();
    return event.key?.toLowerCase() === key || event.code === `Key${key.toUpperCase()}`;
}

function handlePasteEvent(event) {
    if (isEditableShortcutTarget(event.target)) return;
    if (!isCanvasShortcutTarget(event.target)) return;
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
    } else if (event.key === "Escape") {
        selectedIds.value = [];
    } else if (event.key === "Delete" || event.key === "Backspace") {
        deleteSelected();
    } else if (key === "w") {
        setTransformMode("translate");
    } else if (key === "e") {
        setTransformMode("rotate");
    } else if (key === "r") {
        setTransformMode("scale");
    } else if (key === "f") {
        canvasRef.value?.focusSelection();
    } else if (shortcutKey && key === "a") {
        event.preventDefault();
        canvasRef.value?.selectAllSelectableObjects();
    }
}
</script>
