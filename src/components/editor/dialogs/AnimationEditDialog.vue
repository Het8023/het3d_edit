<template>
    <el-dialog
        v-model="visibleModel"
        class="animation-settings-dialog"
        modal-class="animation-settings-overlay"
        title="编辑动画数据"
        width="min(820px, calc(100vw - 32px))"
        align-center
        lock-scroll
        append-to-body>
        <el-form class="animation-dialog-form" label-position="left" label-width="96px">
            <el-form-item label="目标对象">
                <el-select v-model="dialog.form.targetId" filterable>
                    <el-option label="当前对象" value="self" />
                    <el-option
                        v-for="option in objectOptions"
                        :key="option.value"
                        :label="option.label"
                        :value="option.value" />
                </el-select>
            </el-form-item>
            <el-form-item label="名称">
                <el-input v-model="dialog.form.name" clearable />
            </el-form-item>
            <div class="animation-form-grid">
                <el-form-item label="启用">
                    <el-switch v-model="dialog.form.enabled" />
                </el-form-item>
                <el-form-item label="自动播放">
                    <el-switch v-model="dialog.form.autoPlay" :disabled="!dialog.form.enabled" />
                </el-form-item>
            </div>
            <el-form-item label="启动延迟">
                <el-input-number
                    v-model="dialog.form.delaySeconds"
                    :min="0"
                    :step="0.1"
                    controls-position="right" />
            </el-form-item>
            <el-form-item label="默认缓动">
                <el-select v-model="dialog.form.easing">
                    <el-option
                        v-for="option in easingOptions"
                        :key="option.value"
                        :label="option.label"
                        :value="option.value" />
                </el-select>
            </el-form-item>
            <div class="animation-form-grid">
                <el-form-item label="循环模式">
                    <el-select v-model="dialog.form.loopMode">
                        <el-option
                            v-for="option in loopModeOptions"
                            :key="option.value"
                            :label="option.label"
                            :value="option.value" />
                    </el-select>
                </el-form-item>
                <el-form-item label="循环次数">
                    <el-input-number
                        v-model="dialog.form.loopCount"
                        :min="0"
                        :step="1"
                        controls-position="right" />
                </el-form-item>
                <el-form-item label="动画速率">
                    <el-input-number
                        v-model="dialog.form.speed"
                        :min="0.1"
                        :max="10"
                        :step="0.1"
                        controls-position="right" />
                </el-form-item>
                <el-form-item label="结束状态">
                    <el-select v-model="dialog.form.endState">
                        <el-option
                            v-for="option in endStateOptions"
                            :key="option.value"
                            :label="option.label"
                            :value="option.value" />
                    </el-select>
                </el-form-item>
            </div>
        </el-form>

        <div class="animation-segment-list">
            <section
                v-for="(segment, segmentIndex) in dialog.form.segments"
                :key="segment.id"
                class="animation-segment-card">
                <div class="animation-segment-header">
                    <strong>时间段{{ segmentIndex + 1 }}</strong>
                    <span>
                        <el-button
                            circle
                            text
                            :icon="Copy"
                            title="复制时间段"
                            @click="duplicateSegment(segmentIndex)" />
                        <el-button
                            circle
                            text
                            type="danger"
                            :icon="Delete"
                            title="删除时间段"
                            @click="deleteSegment(segmentIndex)" />
                    </span>
                </div>
                <div class="animation-time-grid animation-time-grid-three">
                    <label>
                        <span>开始时间</span>
                        <el-input-number
                            v-model="segment.startTime"
                            :min="0"
                            :step="0.1"
                            controls-position="right" />
                    </label>
                    <label>
                        <span>结束时间</span>
                        <el-input-number
                            v-model="segment.endTime"
                            :min="0"
                            :step="0.1"
                            controls-position="right" />
                    </label>
                    <label>
                        <span>缓动</span>
                        <el-select v-model="segment.easing">
                            <el-option
                                v-for="option in easingOptions"
                                :key="option.value"
                                :label="option.label"
                                :value="option.value" />
                        </el-select>
                    </label>
                </div>
                <div class="animation-property-table">
                    <div class="animation-property-head animation-property-head-wide">
                        <span>属性</span>
                        <span>开始值</span>
                        <span>结束值</span>
                        <span>取值</span>
                        <span></span>
                    </div>
                    <div
                        v-for="(property, propertyIndex) in segment.properties"
                        :key="property.id"
                        class="animation-property-row animation-property-row-wide">
                        <el-select v-model="property.property" placeholder="选择属性">
                            <el-option
                                v-for="option in propertyOptions"
                                :key="option.value"
                                :label="option.label"
                                :value="option.value" />
                        </el-select>
                        <el-input-number
                            v-model="property.startValue"
                            :step="0.1"
                            controls-position="right" />
                        <el-input-number
                            v-model="property.endValue"
                            :step="0.1"
                            controls-position="right" />
                        <span class="animation-current-actions">
                            <el-button text title="填入开始值" @click="fillCurrent(property, 'startValue')">始</el-button>
                            <el-button text title="填入结束值" @click="fillCurrent(property, 'endValue')">终</el-button>
                        </span>
                        <span class="animation-property-actions">
                            <el-button
                                circle
                                text
                                :icon="Copy"
                                title="复制属性"
                                @click="duplicateProperty(segment, propertyIndex)" />
                            <el-button
                                circle
                                text
                                type="danger"
                                :icon="Delete"
                                title="删除属性"
                                @click="deleteProperty(segment, propertyIndex)" />
                        </span>
                    </div>
                    <el-button class="add-animation-property" text :icon="Add" @click="addProperty(segment)">
                        新建属性
                    </el-button>
                </div>
            </section>
        </div>

        <div class="animation-dialog-summary">
            动画总时长：{{ totalDurationText }}
            <el-button type="primary" :icon="Add" @click="addSegment">新建时间段</el-button>
        </div>

        <template #footer>
            <el-button @click="visibleModel = false">取消</el-button>
            <el-button type="primary" @click="$emit('confirm')">确认</el-button>
        </template>
    </el-dialog>
</template>

<script setup>
import { computed } from "vue";
import {
    RiAddLine as Add,
    RiDeleteBinLine as Delete,
    RiFileCopyLine as Copy,
} from "@remixicon/vue";
import { cloneData } from "../../../utils/sceneObjects";

const props = defineProps({
    modelValue: { type: Boolean, default: false },
    dialog: { type: Object, required: true },
    activeObject: { type: Object, default: null },
    targetObject: { type: Object, default: null },
    objectOptions: { type: Array, default: () => [] },
    propertyOptions: { type: Array, default: () => [] },
    loopModeOptions: { type: Array, default: () => [] },
    endStateOptions: { type: Array, default: () => [] },
    easingOptions: { type: Array, default: () => [] },
});

const emit = defineEmits(["update:modelValue", "confirm"]);
const visibleModel = computed({
    get: () => props.modelValue,
    set: (value) => emit("update:modelValue", value),
});

const totalDurationText = computed(() => {
    const duration = Math.max(
        0,
        ...(props.dialog.form.segments || []).map((segment) => Number(segment.endTime) || 0),
    );
    return `${duration.toFixed(duration % 1 === 0 ? 0 : 1)} 秒`;
});

function createId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function addSegment() {
    const segments = props.dialog.form.segments;
    const startTime = Math.max(0, ...segments.map((segment) => Number(segment.endTime) || 0));
    segments.push({
        id: createId("segment"),
        startTime,
        endTime: startTime + 1,
        easing: props.dialog.form.easing || "linear",
        properties: [createProperty()],
    });
}

function duplicateSegment(index) {
    const source = props.dialog.form.segments[index];
    if (!source) return;
    const duplicate = cloneData(source);
    const duration = Math.max(Number(source.endTime) - Number(source.startTime), 0.1);
    const startTime = Math.max(
        0,
        ...props.dialog.form.segments.map((segment) => Number(segment.endTime) || 0),
    );
    props.dialog.form.segments.push({
        ...duplicate,
        id: createId("segment"),
        startTime,
        endTime: startTime + duration,
        properties: duplicate.properties.map((property) => ({
            ...property,
            id: createId("property"),
        })),
    });
}

function deleteSegment(index) {
    if (props.dialog.form.segments.length <= 1) return;
    props.dialog.form.segments.splice(index, 1);
}

function addProperty(segment) {
    segment.properties.push(createProperty());
}

function duplicateProperty(segment, index) {
    const source = segment.properties[index];
    if (!source) return;
    segment.properties.splice(index + 1, 0, { ...cloneData(source), id: createId("property") });
}

function deleteProperty(segment, index) {
    if (segment.properties.length <= 1) return;
    segment.properties.splice(index, 1);
}

function createProperty() {
    const property = props.propertyOptions[0]?.value || "position.x";
    const currentValue = getCurrentValue(property);
    return {
        id: createId("property"),
        property,
        startValue: currentValue,
        endValue: currentValue + 1,
    };
}

function fillCurrent(property, field) {
    property[field] = getCurrentValue(property.property);
}

function getCurrentValue(propertyPath) {
    const [field, axis] = String(propertyPath || "").split(".");
    const objectData = props.targetObject || props.activeObject;
    const fallback = field === "scale" ? 1 : 0;
    const value = Number(objectData?.[field]?.[axis]);
    return Number.isFinite(value) ? value : fallback;
}
</script>
