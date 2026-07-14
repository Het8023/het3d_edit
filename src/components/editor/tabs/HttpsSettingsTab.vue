<template>
    <div class="settings-list">
        <div class="setting-row">
            <div class="setting-copy">
                <strong>启用请求</strong>
                <span>按间隔轮询</span>
            </div>
            <div class="setting-control">
                <el-switch
                    v-model="sceneData.httpsConfig.enabled"
                    @change="$emit('apply-https-config', $event)" />
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>使用 Mock 数据</strong>
                <span>开启后每 5 秒更新</span>
            </div>
            <div class="setting-control">
                <el-switch
                    v-model="sceneData.httpsConfig.useMockData"
                    @change="$emit('apply-https-config', $event)" />
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>请求方式</strong>
                <span>GET / POST</span>
            </div>
            <div class="setting-control">
                <el-select
                    v-model="sceneData.httpsConfig.method"
                    @change="$emit('apply-https-config')">
                    <el-option label="GET" value="GET" />
                    <el-option label="POST" value="POST" />
                </el-select>
            </div>
        </div>
        <div class="setting-block">
            <div class="setting-copy">
                <strong>请求地址</strong>
                <span>绝对地址或本地代理路径</span>
            </div>
            <el-input
                v-model="sceneData.httpsConfig.url"
                placeholder="/api/example 或 https://example.com/api"
                clearable
                @input="$emit('apply-https-config')" />
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>Headers 参数</strong>
                <span>请求头 JSON</span>
            </div>
            <div class="setting-control">
                <el-button class="ellipsis-button" @click="$emit('open-editor', 'headers')">
                    ...
                </el-button>
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>Query 参数</strong>
                <span>URL 参数 JSON</span>
            </div>
            <div class="setting-control">
                <el-button class="ellipsis-button" @click="$emit('open-editor', 'query')">
                    ...
                </el-button>
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>Body 参数</strong>
                <span>请求体 JSON</span>
            </div>
            <div class="setting-control">
                <el-button class="ellipsis-button" @click="$emit('open-editor', 'body')">
                    ...
                </el-button>
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>消息处理</strong>
                <span>处理 e 并返回数组</span>
            </div>
            <div class="setting-control">
                <el-button class="ellipsis-button" @click="$emit('open-editor', 'processor')">
                    ...
                </el-button>
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>轮询间隔</strong>
                <span>单位：秒</span>
            </div>
            <div class="setting-control">
                <el-input-number
                    v-model="sceneData.httpsConfig.intervalSeconds"
                    :min="1"
                    :step="1"
                    controls-position="right"
                    @change="$emit('apply-https-config')" />
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy">
                <strong>最近状态</strong>
                <span>{{ httpsRequestState.lastAt || "未请求" }}</span>
            </div>
            <div class="setting-control">
                <el-button :loading="httpsRequestState.running" @click="$emit('run-request')">
                    立即请求
                </el-button>
            </div>
        </div>
        <p
            v-if="httpsRequestState.lastStatus"
            class="request-status"
            :class="{ error: httpsRequestState.lastError }">
            {{ httpsRequestState.lastStatus }}
        </p>
    </div>
</template>

<script setup>
defineProps({
    sceneData: {
        type: Object,
        required: true,
    },
    httpsRequestState: {
        type: Object,
        required: true,
    },
});

defineEmits(["apply-https-config", "open-editor", "run-request"]);
</script>
