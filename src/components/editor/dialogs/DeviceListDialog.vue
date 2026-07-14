<template>
    <el-dialog v-model="visibleModel" title="设备列表" width="720px" append-to-body>
        <div class="device-list-dialog">
            <div class="device-filter-bar">
                <el-input
                    v-model="dialog.deviceName"
                    clearable
                    placeholder="请输入设备名称"
                    @keyup.enter="$emit('search')" />
                <el-button type="primary" @click="$emit('search')">查询</el-button>
            </div>
            <el-table
                v-loading="dialog.loading"
                :data="dialog.records"
                border
                class="device-table"
                empty-text="暂无设备"
                max-height="360"
                @row-click="$emit('select-device', $event)">
                <el-table-column width="56" align="center">
                    <template #default="{ row }">
                        <input
                            class="device-radio"
                            name="deviceSelect"
                            type="radio"
                            :checked="dialog.selectedDeviceId === row.id"
                            @click.stop
                            @change.stop="$emit('select-device', row)" />
                    </template>
                </el-table-column>
                <el-table-column prop="deviceName" label="设备名称" min-width="180" />
                <el-table-column prop="deviceNo" label="设备编号" min-width="180" />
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
                :disabled="!dialog.selectedDeviceId"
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
    "search",
    "select-device",
    "page-change",
    "confirm",
]);

const visibleModel = computed({
    get: () => props.modelValue,
    set: (value) => emit("update:modelValue", value),
});
</script>
