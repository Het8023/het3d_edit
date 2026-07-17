<template>
    <el-dialog
        v-model="visibleModel"
        class="animation-settings-dialog"
        modal-class="animation-settings-overlay"
        title="自带动画设置"
        width="min(520px, calc(100vw - 32px))"
        align-center
        lock-scroll
        append-to-body>
        <el-form class="animation-dialog-form" label-position="left" label-width="100px">
            <el-form-item label="动画片段">
                <el-input :model-value="form.name" readonly />
            </el-form-item>
            <el-form-item label="启用">
                <el-switch v-model="form.enabled" />
            </el-form-item>
            <el-form-item label="自动播放">
                <el-switch v-model="form.autoPlay" :disabled="!form.enabled" />
            </el-form-item>
            <el-form-item label="循环模式">
                <el-select v-model="form.loopMode" :disabled="!form.enabled">
                    <el-option label="单向循环" value="normal" />
                    <el-option label="往返循环" value="alternate" />
                </el-select>
            </el-form-item>
            <el-form-item label="循环次数">
                <el-input-number
                    v-model="form.loopCount"
                    :min="0"
                    :step="1"
                    controls-position="right"
                    :disabled="!form.enabled" />
            </el-form-item>
            <el-form-item label="动画速率">
                <el-input-number
                    v-model="form.speed"
                    :min="0.1"
                    :max="10"
                    :step="0.1"
                    controls-position="right"
                    :disabled="!form.enabled" />
            </el-form-item>
            <el-form-item label="结束状态">
                <el-select v-model="form.endState" :disabled="!form.enabled">
                    <el-option label="恢复初始姿态" value="restore" />
                    <el-option label="保持结束姿态" value="keep" />
                </el-select>
            </el-form-item>
        </el-form>
        <template #footer>
            <el-button @click="visibleModel = false">取消</el-button>
            <el-button type="primary" @click="$emit('confirm')">确认</el-button>
        </template>
    </el-dialog>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
    modelValue: { type: Boolean, default: false },
    form: { type: Object, required: true },
});

const emit = defineEmits(["update:modelValue", "confirm"]);
const visibleModel = computed({
    get: () => props.modelValue,
    set: (value) => emit("update:modelValue", value),
});
</script>
