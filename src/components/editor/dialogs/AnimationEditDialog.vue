<template>
    <el-dialog v-model="visibleModel" title="编辑动画数据" width="760px" append-to-body>
        <el-form class="animation-dialog-form" label-position="left" label-width="96px">
            <el-form-item label="选择目标">
                <el-input :model-value="targetLabel" readonly />
            </el-form-item>
            <el-form-item label="名称">
                <el-input v-model="dialog.form.name" clearable />
            </el-form-item>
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
                    controls-position="right"
                    placeholder="0或不设置表示无限循环" />
            </el-form-item>
            <el-form-item label="动画速率">
                <el-input-number
                    v-model="dialog.form.speed"
                    :min="0.1"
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
        </el-form>

        <div class="animation-segment-list">
            <section
                v-for="(segment, segmentIndex) in dialog.form.segments"
                :key="segment.id"
                class="animation-segment-card">
                <div class="animation-segment-header">
                    <strong>时间段{{ segmentIndex + 1 }}</strong>
                    <el-button
                        circle
                        text
                        type="danger"
                        :icon="Delete"
                        title="删除时间段"
                        @click="deleteSegment(segmentIndex)" />
                </div>
                <div class="animation-time-grid">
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
                </div>
                <div class="animation-property-table">
                    <div class="animation-property-head">
                        <span>属性</span>
                        <span>开始值</span>
                        <span>结束值</span>
                        <span></span>
                    </div>
                    <div
                        v-for="(property, propertyIndex) in segment.properties"
                        :key="property.id"
                        class="animation-property-row">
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
                        <el-button
                            circle
                            text
                            type="danger"
                            :icon="Delete"
                            title="删除属性"
                            @click="deleteProperty(segment, propertyIndex)" />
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
import { RiAddLine as Add, RiDeleteBinLine as Delete } from "@remixicon/vue";

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false,
    },
    dialog: {
        type: Object,
        required: true,
    },
    activeObject: {
        type: Object,
        default: null,
    },
    propertyOptions: {
        type: Array,
        default: () => [],
    },
    loopModeOptions: {
        type: Array,
        default: () => [],
    },
    endStateOptions: {
        type: Array,
        default: () => [],
    },
});

const emit = defineEmits(["update:modelValue", "confirm"]);

const visibleModel = computed({
    get: () => props.modelValue,
    set: (value) => emit("update:modelValue", value),
});

const targetLabel = computed(() => {
    const name = props.activeObject?.name || "当前对象";
    return `(同源(自己)(0))${name}`;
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
        properties: [createProperty()],
    });
}

function deleteSegment(index) {
    if (props.dialog.form.segments.length <= 1) return;
    props.dialog.form.segments.splice(index, 1);
}

function addProperty(segment) {
    segment.properties.push(createProperty());
}

function deleteProperty(segment, index) {
    if (segment.properties.length <= 1) return;
    segment.properties.splice(index, 1);
}

function createProperty() {
    const firstOption = props.propertyOptions[0]?.value || "position.x";
    return {
        id: createId("property"),
        property: firstOption,
        startValue: 0,
        endValue: 1,
    };
}
</script>
