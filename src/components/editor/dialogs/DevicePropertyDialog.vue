<template>
    <el-dialog v-model="visibleModel" title="属性列表" width="720px" append-to-body>
        <div class="device-property-dialog">
            <div v-if="dialog.device" class="selected-device-summary">
                <div class="selected-device-info">
                    <strong>{{ dialog.device.deviceName }}</strong>
                    <span>{{ dialog.device.deviceNo }}</span>
                </div>
                <el-button size="small" @click="$emit('change-device')">更换设备</el-button>
            </div>
            <div class="device-filter-bar">
                <el-input
                    v-model="dialog.propertyName"
                    clearable
                    placeholder="请输入属性名称"
                    @clear="$emit('search')"
                    @keyup.enter="$emit('search')" />
                <el-button type="primary" @click="$emit('search')">查询</el-button>
            </div>
            <el-table
                :data="dialog.records"
                border
                class="device-table"
                empty-text="暂无属性"
                max-height="420"
                @row-click="$emit('select-property', $event)">
                <el-table-column width="56" align="center">
                    <template #default="{ row }">
                        <input
                            class="device-radio"
                            name="devicePropertySelect"
                            type="radio"
                            :checked="dialog.selectedIdentifier === row.identifier"
                            @click.stop
                            @change.stop="$emit('select-property', row)" />
                    </template>
                </el-table-column>
                <el-table-column prop="name" label="名称" min-width="180" />
                <el-table-column prop="identifier" label="标识符" min-width="160" />
            </el-table>
            <el-pagination
                class="device-pagination"
                background
                layout="prev, pager, next, total"
                :current-page="dialog.current"
                :page-size="dialog.size"
                :total="dialog.total"
                @current-change="$emit('page-change', $event)" />
        </div>
        <template #footer>
            <el-button @click="visibleModel = false">取消</el-button>
            <el-button
                type="primary"
                :disabled="!dialog.selectedIdentifier"
                @click="$emit('confirm')">
                确定
            </el-button>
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

const emit = defineEmits([
    "update:modelValue",
    "change-device",
    "search",
    "select-property",
    "page-change",
    "confirm",
]);

const visibleModel = computed({
    get: () => props.modelValue,
    set: (value) => emit("update:modelValue", value),
});
</script>
