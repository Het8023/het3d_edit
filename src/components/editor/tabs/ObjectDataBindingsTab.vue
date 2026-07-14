<template>
    <div class="data-binding-panel">
        <div class="binding-toolbar">
            <el-button type="primary" :icon="Plus" @click="$emit('add-data')">
                添加数据
            </el-button>
        </div>
        <el-empty v-if="activeDataBindings.length === 0" description="暂无数据" :image-size="80" />
        <div v-else class="data-binding-list">
            <div
                v-for="item in activeDataBindings"
                :key="item.id"
                class="data-binding-row">
                <span class="binding-name" :title="getDataBindingLabel(item)">
                    {{ getDataBindingLabel(item) }}
                </span>
                <span class="binding-value" :title="formatDataBindingValue(item)">
                    {{ formatDataBindingValue(item) }}
                </span>
                <el-button
                    circle
                    :icon="LinksIcon"
                    title="绑定数据"
                    @click="$emit('bind-device', item)" />
                <el-button
                    circle
                    :icon="Edit"
                    title="编辑信息"
                    @click="$emit('edit-data', item)" />
                <el-button
                    circle
                    type="danger"
                    :icon="Delete"
                    title="删除"
                    @click="$emit('delete-data', item)" />
            </div>
        </div>
    </div>
</template>

<script setup>
import {
    RiAddLine as Plus,
    RiDeleteBinLine as Delete,
    RiEditLine as Edit,
    RiLinksLine as LinksIcon,
} from "@remixicon/vue";

defineProps({
    activeDataBindings: {
        type: Array,
        default: () => [],
    },
    formatDataBindingValue: {
        type: Function,
        required: true,
    },
});

defineEmits(["add-data", "bind-device", "edit-data", "delete-data"]);

function getDataBindingLabel(item) {
    return String(item.displayName || "").trim() || item.propName || "-";
}
</script>
