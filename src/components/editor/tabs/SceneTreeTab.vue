<template>
    <div class="scene-tree-tab">
        <el-input
            v-model="keywordModel"
            :prefix-icon="Search"
            clearable
            placeholder="搜索对象"
            class="panel-search" />
        <el-tree
            ref="treeRef"
            node-key="id"
            :data="treeData"
            :props="{ label: 'label', children: 'children' }"
            :current-node-key="selectedId"
            :filter-node-method="filterTreeNode"
            :default-expanded-keys="expandedTreeNodeIds"
            :expand-on-click-node="false"
            highlight-current
            @node-click="$emit('node-click', $event)"
            @node-expand="$emit('node-expand', $event)"
            @node-collapse="$emit('node-collapse', $event)">
            <template #default="{ data }">
                <span class="tree-node">
                    <span class="tree-node-main">
                        <el-icon><Connection /></el-icon>
                        <span>{{ data.label }}</span>
                        <em>{{ data.nodeType }}</em>
                    </span>
                    <span v-if="isTreeActionable(data)" class="tree-node-actions">
                        <button
                            type="button"
                            class="tree-action-btn"
                            :class="{ muted: data.visible === false }"
                            :title="data.visible === false ? '显示' : '隐藏'"
                            @mousedown.stop.prevent
                            @click.stop.prevent="$emit('toggle-visible', data)">
                            <el-icon>
                                <component :is="data.visible === false ? EyeOff : View" />
                            </el-icon>
                        </button>
                        <button
                            type="button"
                            class="tree-action-btn danger"
                            title="删除"
                            @mousedown.stop.prevent
                            @click.stop.prevent="$emit('delete-node', data)">
                            <el-icon><Delete /></el-icon>
                        </button>
                    </span>
                </span>
            </template>
        </el-tree>
    </div>
</template>

<script setup>
import { computed, ref } from "vue";
import {
    RiDeleteBinLine as Delete,
    RiEyeOffLine as EyeOff,
    RiEyeLine as View,
    RiNodeTree as Connection,
    RiSearchLine as Search,
} from "@remixicon/vue";

const props = defineProps({
    keyword: {
        type: String,
        default: "",
    },
    treeData: {
        type: Array,
        default: () => [],
    },
    selectedId: {
        type: String,
        default: "",
    },
    expandedTreeNodeIds: {
        type: Array,
        default: () => [],
    },
    isTreeActionable: {
        type: Function,
        default: () => false,
    },
});

const emit = defineEmits([
    "update:keyword",
    "node-click",
    "node-expand",
    "node-collapse",
    "toggle-visible",
    "delete-node",
]);
const treeRef = ref(null);

const keywordModel = computed({
    get: () => props.keyword,
    set: (value) => emit("update:keyword", value),
});

function filterTreeNode(keyword, node) {
    if (!keyword) return true;
    return node.label?.toLowerCase().includes(keyword.toLowerCase());
}

function filter(value) {
    treeRef.value?.filter(value);
}

function getNode(id) {
    return treeRef.value?.getNode(id);
}

function setCurrentKey(id) {
    treeRef.value?.setCurrentKey(id || null);
}

defineExpose({
    filter,
    getNode,
    setCurrentKey,
});
</script>
