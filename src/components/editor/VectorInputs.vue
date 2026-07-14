<template>
    <div class="vector-inputs">
        <div v-for="axis in axes" :key="axis.key" class="setting-row vector-setting-row">
            <div class="setting-copy">
                <strong>{{ labelPrefix ? `${labelPrefix} ${axis.label}` : axis.label }}</strong>
                <span v-if="description">{{ description }}</span>
            </div>
            <div class="setting-control">
                <el-input-number
                    :model-value="modelValue?.[axis.key]"
                    :step="step"
                    :min="min"
                    controls-position="right"
                    @change="updateValue(axis.key, $event)" />
            </div>
        </div>
    </div>
</template>

<script setup>
const props = defineProps({
    modelValue: {
        type: Object,
        required: true,
    },
    step: {
        type: Number,
        default: 0.1,
    },
    min: {
        type: Number,
        default: undefined,
    },
    labelPrefix: {
        type: String,
        default: "",
    },
    description: {
        type: String,
        default: "",
    },
});

const emit = defineEmits(["update:modelValue", "change"]);

const axes = [
    { key: "x", label: "X" },
    { key: "y", label: "Y" },
    { key: "z", label: "Z" },
];

function updateValue(key, value) {
    const next = {
        ...props.modelValue,
        [key]: Number(value || 0),
    };
    emit("update:modelValue", next);
    emit("change", next);
}
</script>
