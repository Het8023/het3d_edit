<template>
    <div class="model-resources-tab">
        <div class="resource-toolbar">
            <el-button size="small" :icon="FolderAdd" @click="$emit('add-group')">
                新增组
            </el-button>
        </div>
        <div class="model-groups">
            <section v-for="group in modelGroups" :key="group.id" class="model-group">
                <button class="model-group-header" @click="toggleGroup(group.id)">
                    <span>
                        <el-icon :class="{ expanded: isExpanded(group.id) }">
                            <ArrowRight />
                        </el-icon>
                        {{ group.name }}
                    </span>
                    <el-button
                        v-if="!group.readonly"
                        size="small"
                        text
                        :icon="Plus"
                        @click.stop="$emit('add-model', group.id)">
                        新增模型
                    </el-button>
                </button>
                <div v-show="isExpanded(group.id)" class="model-card-grid">
                    <button
                        v-for="resource in group.children"
                        :key="resource.id"
                        class="model-card"
                        draggable="true"
                        @dragstart="$emit('drag-start', $event, resource)"
                        @click="$emit('add-resource', resource)">
                        <el-icon>
                            <component :is="getModelIcon(resource)" />
                        </el-icon>
                        <span>{{ resource.name }}</span>
                    </button>
                </div>
            </section>
        </div>
    </div>
</template>

<script setup>
import {
    RiAddLine as Plus,
    RiArrowRightSLine as ArrowRight,
    RiBox3Line as Box,
    RiBuilding3Line as Building,
    RiCircleLine as Sphere,
    RiDatabase2Line as Cylinder,
    RiFolderAddLine as FolderAdd,
    RiRectangleLine as Plane,
    RiShapesLine as Model,
} from "@remixicon/vue";

const props = defineProps({
    modelGroups: {
        type: Array,
        default: () => [],
    },
    expandedGroupIds: {
        type: Array,
        default: () => [],
    },
});

const emit = defineEmits([
    "update:expandedGroupIds",
    "add-group",
    "add-model",
    "drag-start",
    "add-resource",
]);

const modelIconMap = {
    box: Box,
    Cube: Box,
    sphere: Sphere,
    CirclePlus: Sphere,
    cylinder: Cylinder,
    Coin: Cylinder,
    plane: Plane,
    Crop: Plane,
    localModel: Model,
    Model,
    Building,
};

function isExpanded(groupId) {
    return props.expandedGroupIds.includes(groupId);
}

function toggleGroup(groupId) {
    emit(
        "update:expandedGroupIds",
        isExpanded(groupId)
            ? props.expandedGroupIds.filter((id) => id !== groupId)
            : [...props.expandedGroupIds, groupId],
    );
}

function getModelIcon(resource) {
    return modelIconMap[resource.icon] || modelIconMap[resource.type] || Box;
}
</script>
