<template>
    <el-dialog
        v-model="visibleModel"
        :title="dialog.mode === 'edit' ? '编辑数据' : '添加数据'"
        width="640px"
        append-to-body>
        <el-form class="data-dialog-form" label-position="left" label-width="92px">
            <el-form-item label="显示名称">
                <el-input v-model="dialog.form.displayName" clearable />
            </el-form-item>
            <el-form-item label="属性名" required>
                <el-input v-model="dialog.form.propName" clearable />
            </el-form-item>
        </el-form>
        <template #footer>
            <el-button @click="visibleModel = false">取消</el-button>
            <el-button type="primary" @click="$emit('confirm')">确定</el-button>
        </template>
    </el-dialog>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false,
    },
    dialog: {
        type: Object,
        required: true,
    },
});

const emit = defineEmits(["update:modelValue", "confirm"]);

const visibleModel = computed({
    get: () => props.modelValue,
    set: (value) => emit("update:modelValue", value),
});
</script>
