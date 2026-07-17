<template>
    <div class="settings-list">
        <div class="setting-row">
            <div class="setting-copy">
                <strong>背景颜色</strong>
                <span>画布背景</span>
            </div>
            <div class="setting-control">
                <el-color-picker
                    v-model="sceneData.canvas.backgroundColor"
                    @change="$emit('apply-scene-settings')" />
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>网格</strong>
                <span>地面辅助线</span>
            </div>
            <div class="setting-control">
                <el-switch
                    v-model="sceneData.canvas.showGrid"
                    @change="$emit('apply-scene-settings')" />
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>坐标轴</strong>
                <span>XYZ 方向辅助线</span>
            </div>
            <div class="setting-control">
                <el-switch
                    v-model="sceneData.canvas.showAxes"
                    @change="$emit('apply-scene-settings')" />
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>坐标轴长度</strong>
                <span>XYZ 辅助线显示长度</span>
            </div>
            <div class="setting-control">
                <el-input-number
                    v-model="sceneData.canvas.axesSize"
                    :min="0.1"
                    :max="1000000"
                    :step="1"
                    :precision="2"
                    controls-position="right"
                    @change="$emit('apply-scene-settings')" />
            </div>
        </div>

        <div class="setting-section-title">
            <strong>动画设置</strong>
            <span>场景播放策略</span>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>启用场景动画</strong>
                <span>关闭后停止全部动画</span>
            </div>
            <div class="setting-control">
                <el-switch
                    v-model="sceneData.animationSettings.enabled"
                    @change="$emit('apply-animation-settings')" />
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>全局速率</strong>
                <span>与单个动画速率相乘</span>
            </div>
            <div class="setting-control">
                <el-input-number
                    v-model="sceneData.animationSettings.globalSpeed"
                    :min="0.1"
                    :max="4"
                    :step="0.1"
                    controls-position="right"
                    @change="$emit('apply-animation-settings')" />
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>页面不可见时暂停</strong>
                <span>返回页面后继续播放</span>
            </div>
            <div class="setting-control">
                <el-switch
                    v-model="sceneData.animationSettings.pauseWhenHidden"
                    @change="$emit('apply-animation-settings')" />
            </div>
        </div>

        <div class="setting-section-title">
            <strong>灯光设置</strong>
            <span>当前默认光照</span>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>环境光颜色</strong>
                <span>整体基础光照</span>
            </div>
            <div class="setting-control">
                <el-color-picker
                    v-model="sceneData.lights.ambient.color"
                    @change="$emit('apply-light-settings')" />
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>环境光强度</strong>
                <span>默认 1.6</span>
            </div>
            <div class="setting-control">
                <el-input-number
                    v-model="sceneData.lights.ambient.intensity"
                    :min="0"
                    :max="10"
                    :step="0.05"
                    :precision="2"
                    controls-position="right"
                    @change="$emit('apply-light-settings')" />
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>方向光颜色</strong>
                <span>主光颜色</span>
            </div>
            <div class="setting-control">
                <el-color-picker
                    v-model="sceneData.lights.directional.color"
                    @change="$emit('apply-light-settings')" />
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>方向光强度</strong>
                <span>默认 1.25</span>
            </div>
            <div class="setting-control">
                <el-input-number
                    v-model="sceneData.lights.directional.intensity"
                    :min="0"
                    :max="10"
                    :step="0.05"
                    :precision="2"
                    controls-position="right"
                    @change="$emit('apply-light-settings')" />
            </div>
        </div>
        <VectorInputs
            v-model="sceneData.lights.directional.position"
            label-prefix="方向光位置"
            description="主光所在坐标"
            @change="$emit('apply-light-settings')" />

        <VectorInputs
            v-model="sceneData.camera.position"
            label-prefix="相机位置"
            description="相机所在坐标"
            @change="$emit('apply-camera-settings')" />
        <VectorInputs
            v-model="sceneData.camera.target"
            label-prefix="目标点"
            description="视角注视坐标"
            @change="$emit('apply-camera-settings')" />
        <div class="setting-row">
            <div class="setting-copy">
                <strong>视角操作</strong>
                <span>恢复默认相机视角</span>
            </div>
            <div class="setting-control">
                <el-button :icon="Aim" @click="$emit('reset-camera')">重置视角</el-button>
            </div>
        </div>
    </div>
</template>

<script setup>
import { RiFocus3Line as Aim } from "@remixicon/vue";
import VectorInputs from "../VectorInputs.vue";

defineProps({
    sceneData: {
        type: Object,
        required: true,
    },
});

defineEmits([
    "apply-scene-settings",
    "apply-light-settings",
    "apply-camera-settings",
    "apply-animation-settings",
    "reset-camera",
]);
</script>
