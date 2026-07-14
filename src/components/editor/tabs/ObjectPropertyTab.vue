<template>
    <el-collapse v-model="sectionsModel" class="property-collapse">
        <el-collapse-item title="基础信息" name="basic">
            <div class="settings-list">
                <div class="setting-row">
                    <div class="setting-copy">
                        <strong>对象名称</strong>
                        <span>场景树显示名称</span>
                    </div>
                    <div class="setting-control">
                        <el-input v-model="activeObject.name" @input="$emit('apply-object-edit')" />
                    </div>
                </div>
                <div class="property-meta-grid">
                    <p>
                        <span>ID</span>
                        <strong>{{ activeObject.id }}</strong>
                    </p>
                    <p>
                        <span>对象类型</span>
                        <strong>{{ objectTypeLabel(activeObject.type) }}</strong>
                    </p>
                    <p>
                        <span>节点范围</span>
                        <strong>{{ nodeTypeLabel(activeObject.nodeType) }}</strong>
                    </p>
                </div>
            </div>
        </el-collapse-item>

        <el-collapse-item title="变换" name="transform">
            <div class="settings-list">
                <div class="setting-group-label">位置</div>
                <VectorInputs
                    v-model="activeObject.position"
                    label-prefix="位置"
                    description="对象中心坐标"
                    @change="$emit('apply-object-edit')" />
                <div class="setting-group-label">旋转</div>
                <VectorInputs
                    v-model="activeObject.rotation"
                    label-prefix="旋转"
                    description="弧度制旋转角"
                    :step="0.1"
                    @change="$emit('apply-object-edit')" />
                <div class="setting-group-label">缩放</div>
                <VectorInputs
                    v-model="activeObject.scale"
                    label-prefix="缩放"
                    description="对象缩放比例"
                    :step="0.1"
                    :min="0.05"
                    @change="$emit('apply-object-edit')" />
            </div>
        </el-collapse-item>

        <el-collapse-item title="显示与交互" name="state">
            <div class="settings-list">
                <div class="setting-row">
                    <div class="setting-copy">
                        <strong>可见</strong>
                        <span>控制当前对象显示</span>
                    </div>
                    <div class="setting-control">
                        <el-switch
                            v-model="activeObject.visible"
                            @change="$emit('apply-object-edit')" />
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-copy">
                        <strong>锁定</strong>
                        <span>禁止拖拽编辑</span>
                    </div>
                    <div class="setting-control">
                        <el-switch
                            v-model="activeObject.locked"
                            @change="$emit('apply-object-edit')" />
                    </div>
                </div>
            </div>
        </el-collapse-item>

        <el-collapse-item title="材质" name="material">
            <div class="settings-list">
                <div class="setting-row">
                    <div class="setting-copy">
                        <strong>基础颜色</strong>
                        <span>{{ materialColorDescription(activeObject) }}</span>
                    </div>
                    <div class="setting-control">
                        <el-color-picker
                            v-model="activeObject.material.color"
                            @change="$emit('apply-object-color-edit')" />
                    </div>
                </div>
                <div v-if="showsMaterialOverride(activeObject)" class="setting-row">
                    <div class="setting-copy">
                        <strong>颜色覆盖</strong>
                        <span>覆盖导入材质颜色</span>
                    </div>
                    <div class="setting-control">
                        <el-switch
                            v-model="activeObject.source.materialColorOverride"
                            @change="$emit('apply-object-edit')" />
                    </div>
                </div>
                <div v-if="activeObject.type === 'icon'" class="setting-row">
                    <div class="setting-copy">
                        <strong>显示文字</strong>
                        <span>精灵标记内显示</span>
                    </div>
                    <div class="setting-control">
                        <el-input
                            v-model="activeObject.material.symbol"
                            maxlength="8"
                            @input="$emit('apply-object-edit')" />
                    </div>
                </div>
                <div v-if="activeObject.type === 'icon'" class="setting-row">
                    <div class="setting-copy">
                        <strong>当前大小</strong>
                        <span>统一缩放图标</span>
                    </div>
                    <div class="setting-control">
                        <el-input-number
                            :model-value="getIconSize(activeObject)"
                            :min="0.1"
                            :step="1"
                            controls-position="right"
                            @change="setIconSize" />
                    </div>
                </div>
                <div v-if="activeObject.type === 'icon'" class="setting-row">
                    <div class="setting-copy">
                        <strong>形状</strong>
                        <span>图标底形样式</span>
                    </div>
                    <div class="setting-control">
                        <el-select
                            v-model="activeObject.material.shape"
                            @change="$emit('apply-object-edit')">
                            <el-option
                                v-for="option in iconShapeOptions"
                                :key="option.value"
                                :label="option.label"
                                :value="option.value" />
                        </el-select>
                    </div>
                </div>
                <div
                    v-if="activeObject.type === 'icon' || activeObject.type === 'image'"
                    class="setting-row">
                    <div class="setting-copy">
                        <strong>材质标签</strong>
                        <span>资源或材质备注</span>
                    </div>
                    <div class="setting-control">
                        <el-input
                            v-model="activeObject.material.label"
                            @input="$emit('apply-object-edit')" />
                    </div>
                </div>
            </div>
        </el-collapse-item>

        <el-collapse-item title="来源与层级" name="source">
            <div class="property-meta-grid">
                <p>
                    <span>父级</span>
                    <strong>
                        {{ activeObjectParent?.name || activeObject.parentId || "无" }}
                    </strong>
                </p>
                <p>
                    <span>父级 ID</span>
                    <strong>{{ activeObject.parentId || "无" }}</strong>
                </p>
                <p>
                    <span>模型路径</span>
                    <strong>{{ activeObject.modelPath || "无" }}</strong>
                </p>
                <p>
                    <span>子级数量</span>
                    <strong>{{ activeObjectChildren.length }}</strong>
                </p>
                <p v-for="item in activeObjectSourceMeta" :key="item.key">
                    <span>{{ item.label }}</span>
                    <strong>{{ item.value }}</strong>
                </p>
            </div>
        </el-collapse-item>

        <el-collapse-item title="操作" name="actions">
            <div class="settings-list">
                <div class="setting-row">
                    <div class="setting-copy">
                        <strong>删除对象</strong>
                        <span>从当前场景移除</span>
                    </div>
                    <div class="setting-control">
                        <el-button type="danger" :icon="Delete" @click="$emit('delete-selected')">
                            删除
                        </el-button>
                    </div>
                </div>
            </div>
        </el-collapse-item>
    </el-collapse>
</template>

<script setup>
import { computed } from "vue";
import { RiDeleteBinLine as Delete } from "@remixicon/vue";
import VectorInputs from "../VectorInputs.vue";

const props = defineProps({
    sections: {
        type: Array,
        default: () => [],
    },
    activeObject: {
        type: Object,
        required: true,
    },
    activeObjectParent: {
        type: Object,
        default: null,
    },
    activeObjectChildren: {
        type: Array,
        default: () => [],
    },
    activeObjectSourceMeta: {
        type: Array,
        default: () => [],
    },
    iconShapeOptions: {
        type: Array,
        default: () => [],
    },
});

const emit = defineEmits([
    "update:sections",
    "apply-object-edit",
    "apply-object-color-edit",
    "delete-selected",
]);

const sectionsModel = computed({
    get: () => props.sections,
    set: (value) => emit("update:sections", value),
});

function objectTypeLabel(type) {
    const labels = {
        box: "立方体",
        sphere: "球体",
        cylinder: "圆柱体",
        plane: "平面",
        icon: "图标",
        image: "图片面片",
        importedModel: "导入模型",
        importedLayer: "导入图层",
    };
    return labels[type] ? `${labels[type]} (${type})` : type || "未知";
}

function nodeTypeLabel(nodeType) {
    const labels = {
        model: "模型",
        layer: "图层",
        mesh: "Mesh",
    };
    return labels[nodeType] ? `${labels[nodeType]} (${nodeType})` : nodeType || "未知";
}

function materialColorDescription(object) {
    if (!object) return "对象材质颜色";
    if (object.type === "importedLayer") return "当前图层材质色";
    if (object.type === "importedModel") return "整个模型材质色";
    return "对象材质颜色";
}

function showsMaterialOverride(object) {
    return Boolean(object?.source && ["importedLayer", "importedModel"].includes(object.type));
}

function getIconSize(object) {
    const size = Number(object?.scale?.x || object?.scale?.y || 1);
    return Number.isFinite(size) ? Number(size.toFixed(4)) : 1;
}

function setIconSize(value) {
    if (!props.activeObject || props.activeObject.type !== "icon") return;
    const size = Math.max(Number(value) || 0.1, 0.1);
    props.activeObject.scale = {
        x: size,
        y: size,
        z: size,
    };
    emit("apply-object-edit");
}
</script>
