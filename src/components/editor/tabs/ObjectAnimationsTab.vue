<template>
    <div class="object-animation-panel">
        <section class="animation-section">
            <div class="animation-section-header">
                <strong>自定义动画</strong>
                <div class="animation-header-actions">
                    <el-button circle text :icon="Stop" title="停止全部动画" @click="$emit('stop-all')" />
                    <el-button circle text :icon="AddBox" title="新建动画" @click="$emit('add-animation')" />
                    <el-button
                        circle
                        text
                        :icon="FileCopy"
                        title="复制动画"
                        :disabled="!animations.length"
                        @click="$emit('duplicate-animation')" />
                </div>
            </div>

            <el-empty v-if="animations.length === 0" description="暂无动画" :image-size="72" />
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
                    <span class="animation-name-block">
                        <span class="animation-name">{{ animation.name || "未命名动画" }}</span>
                        <small>{{ getStatusLabel(animation.id, "custom") }}</small>
                    </span>
                    <span class="animation-duration">{{ formatDuration(animation) }}</span>
                    <span class="animation-row-actions">
                        <el-button
                            circle
                            text
                            :disabled="animation.enabled === false"
                            :icon="getPlayIcon(animation.id, 'custom')"
                            :title="getPlayTitle(animation.id, 'custom')"
                            @click.stop="togglePlayback(animation.id, 'custom')" />
                        <el-button
                            circle
                            text
                            :disabled="animation.enabled === false"
                            :icon="Restart"
                            title="重新播放"
                            @click.stop="$emit('restart-animation', createLocator(animation.id, 'custom'))" />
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

        <section v-if="showBuiltInSection" class="animation-section built-in-animation-section">
            <div class="animation-section-header">
                <strong>自带动画</strong>
            </div>
            <el-empty
                v-if="builtInAnimations.length === 0"
                description="模型不包含自带动画"
                :image-size="64" />
            <div v-else class="animation-list">
                <button
                    v-for="clip in builtInAnimations"
                    :key="clip.clipKey"
                    type="button"
                    class="animation-list-row built-in-animation-row"
                    @click="$emit('edit-built-in-animation', clip)">
                    <el-checkbox
                        :model-value="clip.enabled === true"
                        @click.stop
                        @change="$emit('toggle-built-in-animation', clip, $event)" />
                    <span class="animation-name-block">
                        <span class="animation-name">{{ clip.name }}</span>
                        <small>{{ getStatusLabel(clip.clipKey, "builtIn") }}</small>
                    </span>
                    <span class="animation-duration">{{ formatClipDuration(clip) }}</span>
                    <span class="animation-row-actions">
                        <el-button
                            circle
                            text
                            :disabled="clip.enabled !== true"
                            :icon="getPlayIcon(clip.clipKey, 'builtIn')"
                            :title="getPlayTitle(clip.clipKey, 'builtIn')"
                            @click.stop="togglePlayback(clip.clipKey, 'builtIn')" />
                        <el-button
                            circle
                            text
                            :disabled="clip.enabled !== true"
                            :icon="Restart"
                            title="重新播放"
                            @click.stop="$emit('restart-animation', createLocator(clip.clipKey, 'builtIn'))" />
                        <el-button
                            circle
                            text
                            :icon="Edit"
                            title="设置自带动画"
                            @click.stop="$emit('edit-built-in-animation', clip)" />
                    </span>
                </button>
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
    RiPauseLine as Pause,
    RiPlayLine as Play,
    RiRestartLine as Restart,
    RiStopLine as Stop,
} from "@remixicon/vue";

const props = defineProps({
    animations: { type: Array, default: () => [] },
    builtInAnimations: { type: Array, default: () => [] },
    selectedAnimationId: { type: String, default: "" },
    animationStates: { type: Object, default: () => ({}) },
    showBuiltInSection: { type: Boolean, default: false },
});

const emit = defineEmits([
    "add-animation",
    "duplicate-animation",
    "select-animation",
    "toggle-animation",
    "edit-animation",
    "delete-animation",
    "toggle-built-in-animation",
    "edit-built-in-animation",
    "play-animation",
    "pause-animation",
    "restart-animation",
    "stop-all",
]);

const statusLabels = {
    idle: "未播放",
    delayed: "等待中",
    playing: "播放中",
    paused: "已暂停",
    completed: "已完成",
    stopped: "已停止",
    error: "播放错误",
};

function createLocator(animationId, sourceType) {
    return { animationId, sourceType };
}

function getState(animationId, sourceType) {
    return props.animationStates[`${sourceType}:${animationId}`] || { status: "idle" };
}

function getStatusLabel(animationId, sourceType) {
    const state = getState(animationId, sourceType);
    const label = statusLabels[state.status] || statusLabels.idle;
    if (!["playing", "paused", "delayed"].includes(state.status)) return label;
    const current = Number(state.currentTime) || 0;
    const duration = Number(state.duration) || 0;
    return `${label} ${current.toFixed(1)} / ${duration.toFixed(1)}s`;
}

function getPlayIcon(animationId, sourceType) {
    return isAnimationRunning(getState(animationId, sourceType).status) ? Pause : Play;
}

function getPlayTitle(animationId, sourceType) {
    return isAnimationRunning(getState(animationId, sourceType).status) ? "暂停动画" : "播放动画";
}

function togglePlayback(animationId, sourceType) {
    const locator = createLocator(animationId, sourceType);
    if (isAnimationRunning(getState(animationId, sourceType).status)) {
        emit("pause-animation", locator);
    } else {
        emit("play-animation", locator);
    }
}

function isAnimationRunning(status) {
    return ["playing", "delayed"].includes(status);
}

function formatDuration(animation) {
    const duration = Math.max(
        0,
        ...(animation?.segments || []).map((segment) => Number(segment?.endTime) || 0),
    );
    return duration > 0 ? `${formatNumber(duration)}s` : "";
}

function formatClipDuration(clip) {
    const duration = Number(clip?.durationSeconds) || 0;
    return duration > 0 ? `${formatNumber(duration)}s` : "";
}

function formatNumber(value) {
    return Number(value).toFixed(value % 1 === 0 ? 0 : 1);
}
</script>
