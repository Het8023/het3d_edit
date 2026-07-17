import { onBeforeUnmount, reactive, watch } from "vue";
import { ElMessage } from "element-plus";
import { data as mockBindingData } from "../../mock/data";
import { sendConfiguredRequest } from "../../services/http";
import { cloneData, findModelById } from "../../utils/sceneObjects";
import {
    applyProcessedDataToSceneBindings,
    defaultHttpsProcessor,
    normalizeHttpsConfigData,
    parseHttpsJsonText,
    runHttpsResponseProcessor,
} from "../../utils/httpsSceneData";

export function useEditorHttps({ sceneData, canvasRef, markDirty }) {
    const httpsRequestState = reactive({
        running: false,
        lastStatus: "",
        lastAt: "",
        lastError: "",
        lastData: [],
    });
    const httpsCodeDialog = reactive({
        visible: false,
        field: "",
        title: "",
        description: "",
        value: "",
        objectOnly: false,
        language: "json",
    });
    const fieldMeta = {
        headers: {
            title: "Headers 参数",
            description: "编辑请求头 JSON。场景请求只会携带这里显式配置的请求头。",
            objectOnly: true,
            language: "json",
        },
        query: {
            title: "Query 参数",
            description: "编辑 URL Query 参数 JSON，POST 请求也会同时携带这些参数。",
            objectOnly: true,
            language: "json",
        },
        body: {
            title: "Body 参数",
            description: "编辑请求体 JSON。POST 请求会作为 body 发送，GET 请求不会发送 body。",
            objectOnly: false,
            language: "json",
        },
        processor: {
            title: "消息处理",
            description: "可直接编写 JavaScript，e 是接口响应体；最终需要返回 { dataId, value }[]。",
            objectOnly: false,
            language: "javascript",
        },
    };
    let pollingTimer = null;
    let pollingSignature = "";

    watch(
        () => [
            sceneData.value?.httpsConfig?.enabled,
            sceneData.value?.httpsConfig?.useMockData,
            sceneData.value?.httpsConfig?.url,
            sceneData.value?.httpsConfig?.method,
            sceneData.value?.httpsConfig?.headers,
            sceneData.value?.httpsConfig?.query,
            sceneData.value?.httpsConfig?.body,
            sceneData.value?.httpsConfig?.processor,
            sceneData.value?.httpsConfig?.intervalSeconds,
        ],
        (current, previous) => {
            const enabledNow = Boolean(current?.[1] || (current?.[0] && current?.[2]));
            const wasEnabled = Boolean(previous?.[1] || (previous?.[0] && previous?.[2]));
            restartHttpsPolling({ immediate: enabledNow && !wasEnabled });
        },
    );

    onBeforeUnmount(clearHttpsPolling);

    function normalizeHttpsConfig() {
        if (!sceneData.value) return null;
        const config = sceneData.value.httpsConfig || {};
        if (!sceneData.value.httpsConfig) sceneData.value.httpsConfig = config;
        Object.assign(config, normalizeHttpsConfigData(config));
        return config;
    }

    function applyHttpsConfig(value) {
        normalizeHttpsConfig();
        markDirty();
        restartHttpsPolling({ immediate: value === true });
    }

    function openHttpsJsonEditor(field) {
        const meta = fieldMeta[field];
        if (!meta) return;
        const config = normalizeHttpsConfig();
        Object.assign(httpsCodeDialog, {
            field,
            title: meta.title,
            description: meta.description,
            value: config?.[field] || (meta.language === "javascript" ? defaultHttpsProcessor() : "{}"),
            objectOnly: meta.objectOnly,
            language: meta.language,
            visible: true,
        });
    }

    function confirmHttpsJsonEditor(value) {
        if (!sceneData.value?.httpsConfig || !httpsCodeDialog.field) return;
        sceneData.value.httpsConfig[httpsCodeDialog.field] = value;
        httpsCodeDialog.visible = false;
        applyHttpsConfig();
    }

    function clearHttpsPolling() {
        if (pollingTimer) clearInterval(pollingTimer);
        pollingTimer = null;
    }

    function restartHttpsPolling({ immediate = false } = {}) {
        const config = normalizeHttpsConfig();
        const signature = JSON.stringify(config || {});
        if (!config?.useMockData && (!config?.enabled || !config.url)) {
            clearHttpsPolling();
            pollingSignature = signature;
            return;
        }
        if (pollingTimer && signature === pollingSignature) {
            if (immediate) runHttpsRequest();
            return;
        }
        clearHttpsPolling();
        pollingSignature = signature;
        const intervalSeconds = config.useMockData ? 5 : config.intervalSeconds;
        pollingTimer = setInterval(runHttpsRequest, intervalSeconds * 1000);
        if (immediate) runHttpsRequest();
    }

    async function runHttpsRequest({ manual = false } = {}) {
        if (httpsRequestState.running && !manual) return;
        const config = normalizeHttpsConfig();
        if (!config?.useMockData && !config?.url) {
            if (manual) ElMessage.warning("请先填写请求地址");
            return;
        }
        if (config.useMockData) return runMockRequest(manual);
        const headers = parseField(config.headers, "Headers 参数", manual, { objectOnly: true });
        const query = parseField(config.query, "Query 参数", manual, { objectOnly: true });
        const body = parseField(config.body, "Body 参数", manual);
        if (!headers.ok || !query.ok || !body.ok) return;
        httpsRequestState.running = true;
        try {
            const method = config.method === "POST" ? "POST" : "GET";
            const options = { method, url: config.url, timeout: 10000 };
            if (hasRequestValue(headers.value)) options.headers = headers.value;
            if (hasRequestValue(query.value)) options.query = query.value;
            if (hasRequestValue(body.value)) options.body = body.value;
            const responseData = await sendConfiguredRequest(options);
            const processedData = await runHttpsResponseProcessor(responseData, config.processor);
            applyProcessedData(processedData, `${method} 请求成功`);
        } catch (error) {
            const message = error.response ? `${config.method} ${error.response.status}` : error.message;
            setStatus(message, message);
            if (manual) ElMessage.error(message);
        } finally {
            httpsRequestState.running = false;
        }
    }

    function runMockRequest(manual) {
        httpsRequestState.running = true;
        try {
            const processedData = mockBindingData
                .filter((item) => item?.dataId && Object.prototype.hasOwnProperty.call(item, "value"))
                .map((item) => {
                    const numericValue = Number(item.value);
                    return {
                        dataId: `${item.dataId}-${item.dataId}`,
                        value: Number.isNaN(numericValue)
                            ? item.value
                            : numericValue + Math.floor(Math.random() * 100) + 1,
                    };
                });
            console.log("Mock binding data", processedData);
            applyProcessedData(processedData, "Mock 数据更新成功");
        } catch (error) {
            setStatus(error.message, error.message);
            if (manual) ElMessage.error(error.message);
        } finally {
            httpsRequestState.running = false;
        }
    }

    function applyProcessedData(processedData, prefix) {
        const changes = applyProcessedDataToSceneBindings(sceneData.value, processedData);
        syncChangedBindingObjectsToCanvas(changes);
        httpsRequestState.lastData = processedData;
        const bindingStatus = changes.length ? `，更新 ${changes.length} 个绑定值` : "";
        setStatus(`${prefix}，获取 ${processedData.length} 条数据${bindingStatus}`);
    }

    function syncChangedBindingObjectsToCanvas(changes = []) {
        const objectIds = Array.from(new Set(changes.map((change) => change.objectId).filter(Boolean)));
        objectIds.forEach((objectId) => {
            const objectData = findModelById(sceneData.value?.models || [], objectId);
            if (objectData) canvasRef.value?.updateSceneObject(cloneData(objectData));
        });
    }

    function parseField(text, label, manual, options = {}) {
        const result = parseHttpsJsonText(text, label, options);
        if (!result.ok) {
            const message = result.message
                .replace("must be a JSON object", "需要是 JSON 对象")
                .replace("JSON error", "JSON 错误");
            result.message = message;
            setStatus(message, message);
            if (manual) ElMessage.warning(message);
        }
        return result;
    }

    function setStatus(status, error = "") {
        httpsRequestState.lastStatus = status;
        httpsRequestState.lastError = error;
        httpsRequestState.lastAt = new Date().toLocaleString();
    }

    function hasRequestValue(value) {
        if (value === undefined) return false;
        if (value === null) return true;
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === "object") return Object.keys(value).length > 0;
        if (typeof value === "string") return value.length > 0;
        return true;
    }

    return {
        httpsRequestState,
        httpsCodeDialog,
        applyHttpsConfig,
        openHttpsJsonEditor,
        confirmHttpsJsonEditor,
        runHttpsRequest,
    };
}
