<template>
    <div class="object-event-panel">
        <div class="binding-toolbar">
            <el-button type="primary" :icon="Plus" @click="$emit('add-event')">
                添加事件
            </el-button>
        </div>
        <el-empty v-if="activeObjectEvents.length === 0" description="暂无事件" :image-size="80" />
        <div v-else class="object-event-list">
            <div
                v-for="(eventItem, index) in activeObjectEvents"
                :key="eventItem.id"
                class="object-event-row">
                <div class="event-row-main">
                    <div class="event-field-row">
                        <span>事件名称</span>
                        <div class="event-name-text">{{ eventItem.name || `事件${index + 1}` }}</div>
                    </div>
                    <div class="event-field-row">
                        <span>触发事件类型</span>
                        <el-select
                            v-model="eventItem.triggerType"
                            placeholder="触发事件类型"
                            @change="$emit('apply-event-edit')">
                            <el-option
                                v-for="option in eventTriggerOptions"
                                :key="option.value"
                                :label="option.label"
                                :value="option.value" />
                        </el-select>
                    </div>
                    <div class="event-field-row">
                        <span>动作类型</span>
                        <el-select
                            v-model="eventItem.actionType"
                            placeholder="动作类型"
                            @change="$emit('apply-event-edit')">
                            <el-option
                                v-for="option in eventActionOptions"
                                :key="option.value"
                                :label="option.label"
                                :value="option.value" />
                        </el-select>
                    </div>
                    <div
                        v-if="eventItem.actionType === 'animationControl' && ensureAnimationControl(eventItem)"
                        class="event-field-row">
                        <span>目标对象 ID</span>
                        <el-select
                            v-model="eventItem.animationControl.targetObjectId"
                            clearable
                            filterable
                            placeholder="留空使用当前对象"
                            @change="$emit('apply-event-edit')">
                            <el-option
                                v-for="option in sceneObjectOptions"
                                :key="option.value"
                                :label="option.label"
                                :value="option.value" />
                        </el-select>
                    </div>
                    <div v-if="eventItem.actionType === 'devicePopover'" class="event-field-row">
                        <span>弹窗类型</span>
                        <el-select
                            v-model="eventItem.popoverMode"
                            placeholder="弹窗类型"
                            @change="$emit('apply-event-edit')">
                            <el-option
                                v-for="option in devicePopoverModeOptions"
                                :key="option.value"
                                :label="option.label"
                                :value="option.value" />
                        </el-select>
                    </div>
                    <div v-if="eventItem.actionType === 'devicePopover'" class="event-field-row">
                        <span>设备编号</span>
                        <el-input
                            v-model="eventItem.deviceNo"
                            placeholder="请输入设备编号"
                            @input="$emit('apply-event-edit')" />
                    </div>
                    <template v-if="eventItem.actionType === 'modelExplode' && ensureExplodeConfig(eventItem)">
                        <div class="event-field-row">
                            <span>目标对象</span>
                            <el-input
                                v-model="eventItem.explodeConfig.targetIds"
                                placeholder="多个对象 ID 用英文逗号分隔，留空使用当前对象"
                                @input="$emit('apply-event-edit')" />
                        </div>
                        <div class="event-field-row">
                            <span>展开方向</span>
                            <el-select
                                v-model="eventItem.explodeConfig.direction"
                                placeholder="展开方向"
                                @change="$emit('apply-event-edit')">
                                <el-option
                                    v-for="option in explodeDirectionOptions"
                                    :key="option.value"
                                    :label="option.label"
                                    :value="option.value" />
                            </el-select>
                        </div>
                        <div class="event-field-row">
                            <span>展开间距</span>
                            <el-input-number
                                v-model="eventItem.explodeConfig.spacing"
                                :min="0"
                                :step="0.5"
                                controls-position="right"
                                @change="$emit('apply-event-edit')" />
                        </div>
                        <div
                            v-if="eventItem.explodeConfig.direction === 'custom'"
                            class="event-field-row">
                            <span>自定义偏移</span>
                            <div class="event-vector-inputs">
                                <label class="event-vector-item">
                                    <span>X</span>
                                    <el-input-number
                                        v-model="eventItem.explodeConfig.offset.x"
                                        :step="0.5"
                                        controls-position="right"
                                        @change="$emit('apply-event-edit')" />
                                </label>
                                <label class="event-vector-item">
                                    <span>Y</span>
                                    <el-input-number
                                        v-model="eventItem.explodeConfig.offset.y"
                                        :step="0.5"
                                        controls-position="right"
                                        @change="$emit('apply-event-edit')" />
                                </label>
                                <label class="event-vector-item">
                                    <span>Z</span>
                                    <el-input-number
                                        v-model="eventItem.explodeConfig.offset.z"
                                        :step="0.5"
                                        controls-position="right"
                                        @change="$emit('apply-event-edit')" />
                                </label>
                            </div>
                        </div>
                        <div class="event-field-row">
                            <span>动画时长</span>
                            <el-input-number
                                v-model="eventItem.explodeConfig.duration"
                                :min="0"
                                :step="100"
                                controls-position="right"
                                @change="$emit('apply-event-edit')" />
                        </div>
                        <div class="event-field-row">
                            <span>再次触发收起</span>
                            <el-switch
                                v-model="eventItem.explodeConfig.toggle"
                                @change="$emit('apply-event-edit')" />
                        </div>
                    </template>
                </div>
                <div class="event-row-actions">
                    <el-button
                        v-if="eventItem.actionType === 'customFunction'"
                        :icon="Edit"
                        @click="$emit('open-code-editor', eventItem)">
                        代码编辑
                    </el-button>
                    <el-button
                        type="danger"
                        :icon="Delete"
                        @click="$emit('delete-event', eventItem)">
                        删除
                    </el-button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import {
    RiAddLine as Plus,
    RiDeleteBinLine as Delete,
    RiEditLine as Edit,
} from "@remixicon/vue";

defineProps({
    activeObjectEvents: {
        type: Array,
        default: () => [],
    },
    eventTriggerOptions: {
        type: Array,
        default: () => [],
    },
    eventActionOptions: {
        type: Array,
        default: () => [],
    },
    devicePopoverModeOptions: {
        type: Array,
        default: () => [],
    },
    sceneObjectOptions: {
        type: Array,
        default: () => [],
    },
});

defineEmits(["add-event", "apply-event-edit", "open-code-editor", "delete-event"]);

const explodeDirectionOptions = [
    { label: "向上展开", value: "up" },
    { label: "向下展开", value: "down" },
    { label: "上下展开", value: "both" },
    { label: "自定义偏移", value: "custom" },
];

function ensureExplodeConfig(eventItem) {
    if (!eventItem.explodeConfig || typeof eventItem.explodeConfig !== "object") {
        eventItem.explodeConfig = {};
    }
    eventItem.explodeConfig.targetIds =
        typeof eventItem.explodeConfig.targetIds === "string"
            ? eventItem.explodeConfig.targetIds
            : "";
    eventItem.explodeConfig.direction = [
        "up",
        "down",
        "both",
        "custom",
    ].includes(eventItem.explodeConfig.direction)
        ? eventItem.explodeConfig.direction
        : "up";
    eventItem.explodeConfig.spacing = Number.isFinite(Number(eventItem.explodeConfig.spacing))
        ? Number(eventItem.explodeConfig.spacing)
        : 2;
    eventItem.explodeConfig.duration = Number.isFinite(Number(eventItem.explodeConfig.duration))
        ? Number(eventItem.explodeConfig.duration)
        : 800;
    eventItem.explodeConfig.toggle = eventItem.explodeConfig.toggle !== false;
    if (!eventItem.explodeConfig.offset || typeof eventItem.explodeConfig.offset !== "object") {
        eventItem.explodeConfig.offset = { x: 0, y: 0, z: 0 };
    }
    return true;
}

function ensureAnimationControl(eventItem) {
    if (!eventItem.animationControl || typeof eventItem.animationControl !== "object") {
        eventItem.animationControl = { targetObjectId: "" };
    }
    eventItem.animationControl.targetObjectId = String(
        eventItem.animationControl.targetObjectId || "",
    ).trim();
    return true;
}
</script>

<style scoped>
.event-vector-inputs {
    display: grid;
    grid-template-columns: 1fr;
    gap: 8px;
    width: 100%;
}

.event-vector-item {
    display: grid;
    grid-template-columns: 20px minmax(0, 1fr);
    align-items: center;
    gap: 8px;
}

.event-vector-item > span {
    color: #64748b;
    font-size: 13px;
}

.event-vector-item :deep(.el-input-number) {
    width: 100%;
}

.event-field-row :deep(.el-input),
.event-field-row :deep(.el-input-number),
.event-field-row :deep(.el-select) {
    width: 100%;
}
</style>
