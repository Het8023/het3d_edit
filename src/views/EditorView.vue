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
                    @scene-change="handleSceneChange"
                    @animation-catalog-ready="handleAnimationCatalogReady"
                    @animation-state-change="handleAnimationStateChange"
                    @animation-finish="handleAnimationFinish"
                    @animation-error="handleAnimationError" />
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
                                @apply-animation-settings="applyAnimationSettings"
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

                        <el-tab-pane label="动画" name="animations">
                            <ObjectAnimationsTab
                                :animations="activeObjectAnimations"
                                :built-in-animations="activeBuiltInAnimations"
                                :selected-animation-id="selectedAnimationId"
                                :animation-states="animationStates"
                                :show-built-in-section="activeObject.type === 'importedModel'"
                                @add-animation="addObjectAnimation"
                                @duplicate-animation="duplicateObjectAnimation"
                                @select-animation="selectObjectAnimation"
                                @toggle-animation="toggleObjectAnimation"
                                @edit-animation="openAnimationDialog"
                                @delete-animation="deleteObjectAnimation"
                                @toggle-built-in-animation="toggleBuiltInAnimation"
                                @edit-built-in-animation="openBuiltInAnimationDialog"
                                @play-animation="playAnimation"
                                @pause-animation="pauseAnimation"
                                @restart-animation="restartAnimation"
                                @stop-all="stopAllAnimations" />
                        </el-tab-pane>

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
                                :scene-object-options="animationObjectOptions"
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
        v-model="eventCodeDialog.visible"
        :title="eventCodeDialog.title"
        :description="eventCodeDialog.description"
        :value="eventCodeDialog.value"
        :object-only="eventCodeDialog.objectOnly"
        :language="eventCodeDialog.language"
        @confirm="confirmEventCodeEditor" />

    <JsonCodeDialog
        v-model="httpsCodeDialog.visible"
        :title="httpsCodeDialog.title"
        :description="httpsCodeDialog.description"
        :value="httpsCodeDialog.value"
        :object-only="httpsCodeDialog.objectOnly"
        :language="httpsCodeDialog.language"
        @confirm="confirmHttpsJsonEditor" />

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
        :target-object="animationTargetObject"
        :object-options="animationObjectOptions"
        :property-options="animationPropertyOptions"
        :loop-mode-options="animationLoopModeOptions"
        :end-state-options="animationEndStateOptions"
        :easing-options="animationEasingOptions"
        @confirm="confirmAnimationDialog" />

    <BuiltInAnimationEditDialog
        v-model="builtInAnimationDialog.visible"
        :form="builtInAnimationDialog.form"
        @confirm="confirmBuiltInAnimationDialog" />
</template>

<script setup>
import { defineAsyncComponent, ref } from "vue";
import { useRouter } from "vue-router";
import {
    RiArrowLeftLine as ArrowLeft,
    RiCheckLine as Check,
    RiDeleteBinLine as Delete,
    RiEyeLine as View,
    RiFocus3Line as Aim,
    RiUpload2Line as Upload,
} from "@remixicon/vue";
import SceneCanvas from "../components/SceneCanvas.vue";
import AnimationEditDialog from "../components/editor/dialogs/AnimationEditDialog.vue";
import BuiltInAnimationEditDialog from "../components/editor/dialogs/BuiltInAnimationEditDialog.vue";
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
import { useEditorAnimations } from "../composables/editor/useEditorAnimations";
import { useEditorDataBindings } from "../composables/editor/useEditorDataBindings";
import { useEditorEvents } from "../composables/editor/useEditorEvents";
import { useEditorHttps } from "../composables/editor/useEditorHttps";
import { useEditorResources } from "../composables/editor/useEditorResources";
import { useEditorScene } from "../composables/editor/useEditorScene";
import { useEditorSelection } from "../composables/editor/useEditorSelection";
import { useEditorShortcuts } from "../composables/editor/useEditorShortcuts";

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
const canvasRef = ref(null);
const dirty = ref(false);

const {
    fileInputRef,
    sceneSettingsTab,
    objectPropertyTab,
    objectPanelSections,
    transformMode,
    goHome,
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
} = useEditorScene({
    projectId: props.projectId,
    router,
    project,
    sceneData,
    selectedIds,
    canvasRef,
    dirty,
});

const {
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
} = useEditorSelection({
    sceneData,
    selectedIds,
    canvasRef,
    markDirty,
});

const {
    activeTab,
    modelGroups,
    expandedModelGroupIds,
    expandedIconGroupIds,
    iconGroups,
    imageResources,
    startDrag,
    addResource,
    addModelGroup,
    addModelToGroup,
} = useEditorResources({ canvasRef, markDirty });

const {
    dataDialog,
    deviceDialog,
    propertyDialog,
    bindingValueModeDialog,
    bindingValueModePropertyLabel,
    activeDataBindings,
    openAddDataDialog,
    openEditDataDialog,
    confirmDataDialog,
    deleteDataBinding,
    openBindingDeviceDialog,
    formatDataBindingValue,
    searchDeviceList,
    selectDeviceForBinding,
    changeDevicePage,
    confirmDeviceForBinding,
    openDeviceListFromProperty,
    searchDeviceProperties,
    selectDeviceProperty,
    changePropertyPage,
    confirmDevicePropertyBinding,
    confirmBindingValueModeDialog,
    resetBindingValueModeDialog,
} = useEditorDataBindings({ activeObject, applyObjectEdit });

const {
    eventCodeDialog,
    eventTriggerOptions,
    eventActionOptions,
    devicePopoverModeOptions,
    activeObjectEvents,
    addObjectEvent,
    applyObjectEventEdit,
    deleteObjectEvent,
    openEventCodeEditor,
    confirmEventCodeEditor,
} = useEditorEvents({ activeObject, applyObjectEdit });

const {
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
    handleAnimationCatalogReady,
    handleAnimationStateChange,
    handleAnimationFinish,
    handleAnimationError,
} = useEditorAnimations({
    activeObject,
    allSceneObjects,
    canvasRef,
    applyObjectEdit,
});

const {
    httpsRequestState,
    httpsCodeDialog,
    applyHttpsConfig,
    openHttpsJsonEditor,
    confirmHttpsJsonEditor,
    runHttpsRequest,
} = useEditorHttps({ sceneData, canvasRef, markDirty });

useEditorShortcuts({
    canvasRef,
    saveCurrentScene,
    deleteSelected,
    selectedIds,
    setTransformMode,
    markDirty,
});
</script>
