<template>
    <div class="object-animation-panel">
        <section class="animation-section">
            <div class="animation-section-header">
                <strong>自定义动画</strong>
                <div class="animation-header-actions">
                    <el-button
                        circle
                        text
                        :icon="AddBox"
                        title="新建动画"
                        @click="$emit('add-animation')" />
                    <el-button
                        circle
                        text
                        :icon="FileCopy"
                        title="复制动画"
                        :disabled="!animations.length"
                        @click="$emit('duplicate-animation')" />
                </div>
            </div>

            <el-empty
                v-if="animations.length === 0"
                description="暂无动画"
                :image-size="72" />
            <div v-else class="animation-list">
                <button
                    v-for="animation in animations"
                    :key="animation.id"
                    type="button"
                    class="animation-list-row"
                    :class="{ active: selectedAnimationId === animation.id }"
                    @click="$emit('select-animation', animation)">
                    <el-checkbox
                        :model-value="animation.enabled !== false"
                        @click.stop
                        @change="$emit('toggle-animation', animation, $event)" />
                    <span class="animation-name">{{ animation.name || "未命名动画" }}</span>
                    <span class="animation-duration">
                        {{ formatDuration(animation) }}
                    </span>
                    <span class="animation-row-actions">
                        <el-button
                            circle
                            text
                            :icon="Edit"
                            title="编辑动画"
                            @click.stop="$emit('edit-animation', animation)" />
                        <el-button
                            circle
                            text
                            type="danger"
                            :icon="Delete"
                            title="删除动画"
                            @click.stop="$emit('delete-animation', animation)" />
                    </span>
                </button>
            </div>
        </section>

        <section class="animation-section built-in-animation-section">
            <div class="animation-section-header">
                <strong>自带动画</strong>
            </div>
            <div class="built-in-animation-empty">
                <span></span>
            </div>
        </section>
    </div>
</template>

<script setup>
import {
    RiAddBoxLine as AddBox,
    RiDeleteBinLine as Delete,
    RiEditLine as Edit,
    RiFileCopyLine as FileCopy,
} from "@remixicon/vue";

defineProps({
    animations: {
        type: Array,
        default: () => [],
    },
    selectedAnimationId: {
        type: String,
        default: "",
    },
});

defineEmits([
    "add-animation",
    "duplicate-animation",
    "select-animation",
    "toggle-animation",
    "edit-animation",
    "delete-animation",
]);

function formatDuration(animation) {
    const duration = Number(animation?.durationSeconds || getSegmentsDuration(animation));
    if (!Number.isFinite(duration) || duration <= 0) return "";
    return `${duration.toFixed(duration % 1 === 0 ? 0 : 1)}s`;
}

function getSegmentsDuration(animation) {
    return Math.max(
        0,
        ...(animation?.segments || []).map((segment) => Number(segment?.endTime) || 0),
    );
}
</script>
