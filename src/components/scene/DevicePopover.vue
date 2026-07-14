<template>
    <div
        v-if="panel.visible"
        ref="panelRef"
        class="device-popover-card"
        :class="{ 'is-floating': !isBuiltIn, 'is-built-in': isBuiltIn }"
        :style="{ left: `${panel.left}px`, top: `${panel.top}px` }"
        @click.stop
        @pointerdown.stop>
        <button type="button" class="device-popover-close" @click="hide">&times;</button>

        <header class="device-popover-header">
            <span>{{ panel.objectName || "设备" }}</span>
            <strong>{{ panel.device?.deviceName || panel.deviceNo || "设备信息" }}</strong>
            <em>{{ panel.device?.deviceNo || panel.deviceNo }}</em>
        </header>

        <div v-if="panel.loading" class="device-popover-state">正在加载设备信息</div>
        <div v-else-if="panel.error" class="device-popover-state error">
            {{ panel.error }}
        </div>
        <div v-else class="device-popover-body">
            <div
                v-for="property in panel.properties"
                :key="property.key"
                class="device-popover-row">
                <span class="device-popover-name">{{ property.name }}</span>
                <div class="device-popover-value">
                    <el-switch
                        v-if="property.componentType === DEVICE_PROPERTY_TYPE.SWITCH"
                        :active-text="property.activeText"
                        :inactive-text="property.inactiveText"
                        inline-prompt
                        size="small"
                        :loading="property.updating"
                        :model-value="getSwitchControlValue(property.rawValue)"
                        @change="updateDevicePopoverProperty(property, $event)" />
                    <el-input-number
                        v-else-if="property.componentType === DEVICE_PROPERTY_TYPE.INPUT_NUMBER"
                        controls-position="right"
                        size="small"
                        :disabled="property.updating"
                        :model-value="getNumberControlValue(property.rawValue)"
                        @change="updateDevicePopoverProperty(property, $event)" />
                    <el-select
                        v-else-if="property.componentType === DEVICE_PROPERTY_TYPE.SELECT"
                        size="small"
                        :disabled="property.updating"
                        :model-value="getSelectControlValue(property)"
                        @change="updateDevicePopoverProperty(property, $event)">
                        <el-option
                            v-for="option in property.options"
                            :key="String(option.value)"
                            :label="option.label"
                            :value="option.value" />
                    </el-select>
                    <el-button
                        v-else-if="property.componentType === DEVICE_PROPERTY_TYPE.BUTTON"
                        size="small"
                        type="primary"
                        :loading="property.updating"
                        @click="updateDevicePopoverProperty(property, true)">
                        {{ property.name }}
                    </el-button>
                    <span
                        v-else-if="property.componentType === DEVICE_PROPERTY_TYPE.TAG"
                        class="device-popover-tag"
                        :style="property.tagStyle">
                        {{ property.displayValue }}
                    </span>
                    <strong v-else>{{ property.displayValue }}</strong>
                </div>
            </div>
            <div v-if="!panel.properties.length" class="device-popover-state">暂无设备属性</div>
        </div>
    </div>
</template>

<script setup>
import { computed, nextTick, reactive, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import http from "../../services/http";

const DEVICE_PROPERTY_TYPE = {
    TEXT: "text",
    SWITCH: "switch",
    INPUT_NUMBER: "number",
    TAG: "tag",
    SELECT: "select",
    BUTTON: "button",
};

const props = defineProps({
    variant: {
        type: String,
        default: "floating",
    },
});
const emit = defineEmits(["close"]);
const isBuiltIn = computed(() => props.variant === "builtIn");
const panelRef = ref(null);
const panel = reactive({
    visible: false,
    loading: false,
    error: "",
    left: 0,
    top: 0,
    anchor: null,
    pointerEvent: null,
    deviceNo: "",
    objectName: "",
    device: null,
    properties: [],
});

let requestId = 0;
const firmwareCache = new Map();

function getDevicePopoverEventDeviceNo(eventItem) {
    const directDeviceNo = String(eventItem?.deviceNo || "").trim();
    if (directDeviceNo) return directDeviceNo;

    const params = eventItem?.params;
    if (!params) return "";
    if (typeof params === "string") {
        const text = params.trim();
        if (!text) return "";
        try {
            const parsed = JSON.parse(text);
            return String(parsed?.deviceNo || text).trim();
        } catch {
            return text;
        }
    }
    if (typeof params === "object") return String(params.deviceNo || "").trim();
    return "";
}

async function show(objectData, eventItem, payload = {}) {
    const deviceNo = getDevicePopoverEventDeviceNo(eventItem);
    if (!deviceNo) {
        ElMessage.warning("请填写设备编号");
        return;
    }

    const currentRequestId = ++requestId;
    panel.visible = true;
    panel.loading = true;
    panel.error = "";
    panel.anchor = payload.anchor || null;
    panel.pointerEvent = payload.pointerEvent || null;
    panel.deviceNo = deviceNo;
    panel.objectName = objectData?.name || "";
    panel.device = null;
    panel.properties = [];
    await nextTick();
    positionPanel();

    try {
        const device = await loadDevicePopoverDeviceDetail(deviceNo);
        if (currentRequestId !== requestId) return;
        if (!device) {
            panel.error = `未找到设备：${deviceNo}`;
            return;
        }
        panel.device = device;
        panel.properties = createDevicePopoverProperties(device);
        await nextTick();
        positionPanel();
    } catch (error) {
        if (currentRequestId !== requestId) return;
        panel.error = error?.message || "设备信息加载失败";
        await nextTick();
        positionPanel();
    } finally {
        if (currentRequestId === requestId) {
            panel.loading = false;
            await nextTick();
            positionPanel();
        }
    }
}

function setAnchor(anchor) {
    if (!panel.visible || !isBuiltIn.value) return;
    panel.anchor = anchor || panel.anchor;
    positionPanel();
}

function positionPanel() {
    if (isBuiltIn.value) {
        positionBuiltInPanel(panel.anchor);
        return;
    }
    positionFloatingPanel(panel.pointerEvent);
}

function positionFloatingPanel(event) {
    const viewportWidth = window.innerWidth || 1024;
    const viewportHeight = window.innerHeight || 768;
    const margin = 12;
    const gap = 14;
    const cardRect = panelRef.value?.getBoundingClientRect();
    const cardWidth = Math.min(cardRect?.width || 360, viewportWidth - margin * 2);
    const cardHeight = Math.min(cardRect?.height || 420, viewportHeight - margin * 2);
    const originX = event?.clientX ?? margin;
    const originY = event?.clientY ?? margin;
    let left = originX + gap;
    let top = originY - cardHeight / 2;

    if (left + cardWidth > viewportWidth - margin) {
        left = originX - cardWidth - gap;
    }

    panel.left = Math.max(margin, Math.min(left, viewportWidth - cardWidth - margin));
    panel.top = Math.max(margin, Math.min(top, viewportHeight - cardHeight - margin));
}

function positionBuiltInPanel(anchor) {
    const containerWidth = Math.max(anchor?.width || window.innerWidth || 1024, 320);
    const containerHeight = Math.max(anchor?.height || window.innerHeight || 768, 320);
    const margin = 14;
    const gap = 24;
    const panelRect = panelRef.value?.getBoundingClientRect();
    const panelWidth = Math.min(panelRect?.width || 330, containerWidth - margin * 2);
    const panelHeight = Math.min(panelRect?.height || 420, containerHeight - margin * 2);
    const originX = anchor?.x ?? containerWidth * 0.45;
    const originY = anchor?.y ?? containerHeight * 0.42;
    let left = originX + gap;
    let top = originY - panelHeight / 2;

    if (left + panelWidth > containerWidth - margin) {
        left = originX - panelWidth - gap;
    }
    if (top + panelHeight > containerHeight - margin) {
        top = containerHeight - panelHeight - margin;
    }

    panel.left = Math.max(margin, Math.min(left, containerWidth - panelWidth - margin));
    panel.top = Math.max(margin, Math.min(top, containerHeight - panelHeight - margin));
}

function hide() {
    requestId += 1;
    panel.visible = false;
    panel.loading = false;
    panel.error = "";
    panel.anchor = null;
    panel.pointerEvent = null;
    panel.device = null;
    panel.properties = [];
    emit("close");
}

async function loadDevicePopoverDevice(deviceNo) {
    const response = await http.post(
        "/brcon/commondeviceinfo/queryAll",
        { deviceNo },
        {
            nomsg: true,
        },
    );
    const records = resolveDevicePopoverRecords(response.data).map(normalizeDevicePopoverRecord);
    return records.find((device) => device.deviceNo === deviceNo) || records[0] || null;
}

async function loadDevicePopoverDeviceDetail(deviceNo) {
    const device = await loadDevicePopoverDevice(deviceNo);
    if (!device) return null;
    const firmware = await loadDevicePopoverFirmware(device);
    return attachDevicePopoverFirmware(device, firmware);
}

async function loadDevicePopoverFirmware(device) {
    const firmwareId = device?.firmwareId || device?.firmwareDepositoryId || device?.firmware?.id;
    if (!firmwareId) return null;

    const cacheKey = String(firmwareId);
    if (firmwareCache.has(cacheKey)) {
        return firmwareCache.get(cacheKey);
    }

    try {
        const response = await http.get("/brcon/firmwaredepository/detail", {
            params: { id: firmwareId },
            nomsg: true,
        });
        const firmware = resolveDevicePopoverPayload(response.data);
        firmwareCache.set(cacheKey, firmware || null);
        return firmware || null;
    } catch {
        firmwareCache.set(cacheKey, null);
        return null;
    }
}

function attachDevicePopoverFirmware(device, firmware) {
    if (!firmware) return device;
    return {
        ...device,
        __devicePopoverFirmware: firmware,
    };
}

function resolveDevicePopoverPayload(payload) {
    return payload?.data?.data ?? payload?.data ?? payload;
}

function resolveDevicePopoverRecords(payload) {
    const page =
        Array.isArray(payload?.data?.records) || Array.isArray(payload?.data?.list)
            ? payload.data
            : Array.isArray(payload?.data?.data?.records) ||
                Array.isArray(payload?.data?.data?.list)
              ? payload.data.data
              : payload?.records || payload?.list
                ? payload
                : payload?.data || payload;

    if (Array.isArray(page?.records)) return page.records;
    if (Array.isArray(page?.list)) return page.list;
    if (Array.isArray(page?.rows)) return page.rows;
    if (Array.isArray(page)) return page;
    return [];
}

function normalizeDevicePopoverRecord(record = {}) {
    return {
        ...record,
        id: record.id || record.deviceId || record.deviceNo || "",
        deviceName: record.deviceName || record.name || record.alias || "-",
        deviceNo: record.deviceNo || record.code || record.sn || "-",
    };
}

function createDevicePopoverProperties(device = {}) {
    const rows = [];
    addDevicePopoverRow(rows, {
        name: "设备地址",
        rawValue: device.addressName || device.address,
    });
    addDevicePopoverRow(rows, {
        name: "在线状态",
        rawValue: device.deviceStatus,
        valuesExplainDisplay: { 1: "在线", 0: "离线" },
    });

    const propertyList = getDevicePopoverPropertyDefinitions(device);
    propertyList.forEach((property, index) => {
        const identifier = getDevicePopoverPropertyIdentifier(property);
        const value = getDevicePropertyRuntimeValue(device, property, identifier);
        addDevicePopoverRow(rows, {
            key: identifier || `property_${index}`,
            identifier,
            name:
                property.name ||
                property.propertyName ||
                property.identifierName ||
                identifier ||
                `属性${index + 1}`,
            rawValue: value,
            sourceType: getDevicePopoverSourceType(property),
            componentType: getDevicePopoverComponentType(property),
            unit: property.unit,
            valuesExplainDisplay: getDevicePopoverValuesExplainDisplay(property),
            tagStyleDisplay: normalizeDevicePopoverMap(property.tagStyleDisplay),
        });
    });

    return rows;
}

function getDevicePopoverPropertyDefinitions(device = {}) {
    const firmwareProperties = Array.isArray(
        device.__devicePopoverFirmware?.modIdentifierDepositories,
    )
        ? device.__devicePopoverFirmware.modIdentifierDepositories
        : [];
    if (firmwareProperties.length) {
        return firmwareProperties.filter(
            (property) => property?.isShow !== 0 && property?.isShow !== false,
        );
    }
    if (Array.isArray(device.dataPropertyList)) return device.dataPropertyList;
    if (Array.isArray(device.properties)) return device.properties;
    return [];
}

function getDevicePopoverPropertyIdentifier(property = {}) {
    return property.identifier || property.code || property.prop || property.propertyCode || "";
}

function getDevicePopoverComponentType(property = {}) {
    const type = String(property.type || "")
        .trim()
        .toLowerCase();
    if (Object.values(DEVICE_PROPERTY_TYPE).includes(type)) return type;
    return String(property.componentType || property.columnType || property.displayType || "")
        .trim()
        .toLowerCase();
}

function getDevicePopoverSourceType(property = {}) {
    const type = String(property.type || "")
        .trim()
        .toLowerCase();
    if (Object.values(DEVICE_PROPERTY_TYPE).includes(type)) {
        return String(property.sourceType || property.dataType || property.valueType || "")
            .trim()
            .toLowerCase();
    }
    return String(type || property.dataType || property.valueType || "")
        .trim()
        .toLowerCase();
}

function getDevicePopoverValuesExplainDisplay(property = {}) {
    return normalizeDevicePopoverMap(
        property.valuesExplainDisplay ||
            property.valuesConfig ||
            property.valueExplainDisplay ||
            property.optionsMap,
    );
}

function normalizeDevicePopoverMap(map) {
    if (!map) return null;
    if (typeof map === "string") {
        try {
            const parsed = JSON.parse(map);
            return parsed && typeof parsed === "object" ? parsed : null;
        } catch {
            return null;
        }
    }
    return typeof map === "object" ? map : null;
}

function formatDevicePopoverText(value) {
    if (value === null || value === undefined || value === "") return "";
    if (typeof value === "object") {
        return String(value.text ?? value.label ?? value.name ?? JSON.stringify(value));
    }
    return String(value);
}

function getDevicePropertyRuntimeValue(device, property, identifier) {
    if (Object.prototype.hasOwnProperty.call(property, "value")) return property.value;
    if (Object.prototype.hasOwnProperty.call(property, "data")) return property.data;
    if (identifier && Object.prototype.hasOwnProperty.call(device, identifier))
        return device[identifier];
    const runtimeProperty = getDevicePopoverRuntimeProperty(device, identifier);
    if (runtimeProperty) {
        if (Object.prototype.hasOwnProperty.call(runtimeProperty, "value"))
            return runtimeProperty.value;
        if (Object.prototype.hasOwnProperty.call(runtimeProperty, "data"))
            return runtimeProperty.data;
    }
    return undefined;
}

function getDevicePopoverRuntimeProperty(device = {}, identifier = "") {
    if (!identifier) return null;
    const propertyLists = [device.dataPropertyList, device.properties].filter(Array.isArray);
    for (const propertyList of propertyLists) {
        const matched = propertyList.find(
            (property) => getDevicePopoverPropertyIdentifier(property) === identifier,
        );
        if (matched) return matched;
    }
    return null;
}

function addDevicePopoverRow(rows, options = {}) {
    const valuesExplainDisplay = normalizeDevicePopoverMap(options.valuesExplainDisplay);
    const tagStyleDisplay = normalizeDevicePopoverMap(options.tagStyleDisplay);
    const rowOptions = {
        ...options,
        valuesExplainDisplay,
        tagStyleDisplay,
    };
    const componentType = normalizeDevicePopoverComponentType(rowOptions);
    const formattedValue = formatDevicePopoverValue(rowOptions.rawValue, rowOptions);
    if (formattedValue === "" && componentType !== DEVICE_PROPERTY_TYPE.BUTTON) return;
    const tagText =
        componentType === DEVICE_PROPERTY_TYPE.TAG
            ? getDevicePopoverTagText(rowOptions.rawValue, valuesExplainDisplay, tagStyleDisplay)
            : "";
    rows.push({
        key: rowOptions.key || rowOptions.name,
        identifier: rowOptions.identifier || "",
        name: rowOptions.name,
        componentType,
        rawValue: rowOptions.rawValue,
        displayValue: tagText || formattedValue || rowOptions.name,
        unit: rowOptions.unit || "",
        sourceType: rowOptions.sourceType || "",
        valuesExplainDisplay,
        options: createDevicePopoverOptions(valuesExplainDisplay, rowOptions.sourceType),
        activeText: getMappedDevicePopoverText(valuesExplainDisplay, true) || "开",
        inactiveText: getMappedDevicePopoverText(valuesExplainDisplay, false) || "关",
        tagStyle: createDevicePopoverTagStyle(
            rowOptions.rawValue,
            valuesExplainDisplay,
            tagStyleDisplay,
        ),
        updating: false,
    });
}

function normalizeDevicePopoverComponentType(options = {}) {
    const componentType = String(options.componentType || "")
        .trim()
        .toLowerCase();
    if (Object.values(DEVICE_PROPERTY_TYPE).includes(componentType)) return componentType;
    if (options.sourceType === "bool") return DEVICE_PROPERTY_TYPE.SWITCH;
    return DEVICE_PROPERTY_TYPE.TEXT;
}

function createDevicePopoverOptions(valuesExplainDisplay, sourceType) {
    if (!valuesExplainDisplay || typeof valuesExplainDisplay !== "object") return [];
    return Object.keys(valuesExplainDisplay).map((key) => ({
        label: formatDevicePopoverText(valuesExplainDisplay[key]),
        value: parseDevicePopoverValue(key, sourceType),
    }));
}

function parseDevicePopoverValue(value, sourceType) {
    const type = String(sourceType || "").toLowerCase();
    if (
        /^-?\d+(\.\d+)?$/.test(String(value)) &&
        ["uint", "real", "int", "number", "float", "double", "decimal", "long"].includes(type)
    ) {
        return Number(value);
    }
    if (["true", "false"].includes(String(value)) && type === "bool") {
        return String(value) === "true";
    }
    return value;
}

function getNumberControlValue(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : undefined;
}

function getSwitchControlValue(value) {
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value !== 0;
    const normalized = String(value ?? "")
        .trim()
        .toLowerCase();
    if (["0", "false", "off", "close", "closed"].includes(normalized)) return false;
    if (["1", "true", "on", "open"].includes(normalized)) return true;
    return Boolean(value);
}

function getSelectControlValue(property) {
    return parseDevicePopoverValue(property?.rawValue, property?.sourceType);
}

function getMappedDevicePopoverText(valuesExplainDisplay, value) {
    if (!valuesExplainDisplay || typeof valuesExplainDisplay !== "object") return "";
    const mapped =
        valuesExplainDisplay[value] ??
        valuesExplainDisplay[String(value)] ??
        valuesExplainDisplay[value === true ? "1" : value === false ? "0" : ""];
    return formatDevicePopoverText(mapped);
}

function createDevicePopoverTagStyle(value, valuesExplainDisplay, tagStyleDisplay) {
    const tagConfig = getDevicePopoverTagConfig(value, tagStyleDisplay);
    const color = tagConfig?.color || tagStyleDisplay?.color || "#23d9ff";
    const fill = tagConfig?.fill !== false;
    const emptyFillColor = createDevicePopoverLightColor(color);
    return {
        color: fill ? "#001425" : color,
        backgroundColor: tagConfig?.backgroundColor || (fill ? color : emptyFillColor),
        border: tagConfig?.border || `1px solid ${fill ? color : emptyFillColor}`,
    };
}

function getDevicePopoverTagText(value, valuesExplainDisplay, tagStyleDisplay) {
    const tagConfig = getDevicePopoverTagConfig(value, tagStyleDisplay);
    return formatDevicePopoverText(
        tagConfig?.text || getMappedDevicePopoverText(valuesExplainDisplay, value) || value,
    );
}

function getDevicePopoverTagConfig(value, tagStyleDisplay) {
    if (!tagStyleDisplay || typeof tagStyleDisplay !== "object") return null;
    const booleanKey = getDevicePopoverBooleanKey(value);
    return (
        tagStyleDisplay[value] ??
        tagStyleDisplay[String(value)] ??
        (booleanKey ? tagStyleDisplay[booleanKey] : null) ??
        null
    );
}

function getDevicePopoverBooleanKey(value) {
    if (typeof value === "boolean") return value ? "true" : "false";
    const normalized = String(value ?? "")
        .trim()
        .toLowerCase();
    if (["1", "true"].includes(normalized)) return "true";
    if (["0", "false"].includes(normalized)) return "false";
    return "";
}

function createDevicePopoverLightColor(color) {
    const hex = String(color || "").trim();
    if (/^#[0-9a-f]{6}$/i.test(hex)) {
        const red = parseInt(hex.slice(1, 3), 16);
        const green = parseInt(hex.slice(3, 5), 16);
        const blue = parseInt(hex.slice(5, 7), 16);
        return `rgba(${red}, ${green}, ${blue}, 0.14)`;
    }
    return "rgba(35, 217, 255, 0.14)";
}

async function updateDevicePopoverProperty(property, value) {
    if (!property?.identifier || !panel.device?.id || property.updating) return;
    const displayValue = formatDevicePopoverValue(value, property);
    const deviceName = panel.device.deviceName || panel.deviceNo;
    const isCommand = property.componentType === DEVICE_PROPERTY_TYPE.BUTTON;
    try {
        await ElMessageBox({
            title: "提示",
            message: isCommand
                ? `是否下发 ${deviceName} 的 ${property.name} 命令`
                : `是否将 ${deviceName} 的 ${property.name} 设置为 ${displayValue}`,
            showCancelButton: true,
            confirmButtonText: "确认",
            cancelButtonText: "取消",
        });
    } catch {
        return;
    }

    property.updating = true;
    try {
        await http.post("/brcon/commondeviceinfo/sendChangeData", {
            deviceIds: [panel.device.id],
            properties: [
                {
                    identifier: property.identifier,
                    data: value,
                },
            ],
        });
        ElMessage.success(isCommand ? "下发成功" : "设置成功");
        await refreshDevicePopoverDevice();
    } catch (error) {
        ElMessage.error(error?.message || "设置失败");
    } finally {
        property.updating = false;
    }
}

async function refreshDevicePopoverDevice() {
    const deviceNo = panel.device?.deviceNo || panel.deviceNo;
    if (!deviceNo) return;
    const device = await loadDevicePopoverDeviceDetail(deviceNo);
    if (!device) return;
    panel.device = device;
    panel.properties = createDevicePopoverProperties(device);
}

function formatDevicePopoverValue(value, { map, valuesExplainDisplay, unit } = {}) {
    if (value === null || value === undefined || value === "") return "";
    const valueMap = normalizeDevicePopoverMap(map || valuesExplainDisplay);
    const mapped =
        valueMap?.[value] ??
        valueMap?.[String(value)] ??
        valueMap?.[getDevicePopoverBooleanKey(value)];
    const displayValue = mapped ?? value;
    const text = formatDevicePopoverText(displayValue);
    return unit ? `${text} ${unit}` : text;
}

defineExpose({
    hide,
    show,
    setAnchor,
});
</script>

<style scoped>
.device-popover-card {
    z-index: 1000;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    width: 360px;
    max-width: calc(100vw - 24px);
    max-height: min(520px, calc(100vh - 24px));
    overflow: hidden;
    color: rgba(232, 247, 255, 0.92);
    background:
        linear-gradient(135deg, rgba(5, 42, 78, 0.96), rgba(2, 17, 36, 0.96)),
        radial-gradient(circle at 0 0, rgba(36, 202, 255, 0.28), transparent 38%);
    border: 1px solid rgba(83, 190, 255, 0.84);
    border-radius: 8px;
    box-shadow:
        0 0 0 1px rgba(31, 170, 255, 0.22) inset,
        0 0 28px rgba(0, 148, 255, 0.32),
        0 20px 42px rgba(0, 9, 22, 0.38);
}

.device-popover-card.is-floating {
    position: fixed;
}

.device-popover-card.is-built-in {
    position: absolute;
    z-index: 18;
    width: 330px;
    max-width: calc(100% - 28px);
    max-height: min(520px, calc(100% - 28px));
}

.device-popover-card::before {
    position: absolute;
    inset: 0;
    z-index: -1;
    content: "";
    background: linear-gradient(110deg, rgba(41, 175, 255, 0.14), transparent 42%);
}

.device-popover-close {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 2;
    display: grid;
    width: 28px;
    height: 28px;
    padding: 0;
    color: #bcefff;
    cursor: pointer;
    background: rgba(16, 67, 104, 0.82);
    border: 1px solid rgba(84, 196, 255, 0.55);
    border-radius: 50%;
    place-items: center;
}

.device-popover-close:hover {
    color: #ffffff;
    background: rgba(35, 217, 255, 0.28);
}

.device-popover-header {
    display: grid;
    gap: 4px;
    padding: 24px 46px 12px 20px;
    border-bottom: 1px solid rgba(97, 188, 242, 0.28);
}

.device-popover-header span {
    overflow: hidden;
    color: rgba(193, 221, 238, 0.76);
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.device-popover-header strong {
    overflow: hidden;
    color: #ffffff;
    font-size: 18px;
    font-weight: 800;
    line-height: 1.2;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.device-popover-header em {
    overflow: hidden;
    color: #23d9ff;
    font-size: 12px;
    font-style: normal;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.device-popover-body {
    min-height: 0;
    padding: 10px 18px 18px;
    overflow: auto;
    scrollbar-color: rgba(68, 184, 255, 0.62) rgba(6, 35, 64, 0.58);
    scrollbar-width: thin;
}

.device-popover-body::-webkit-scrollbar {
    width: 8px;
}

.device-popover-body::-webkit-scrollbar-track {
    background: rgba(6, 35, 64, 0.58);
    border-left: 1px solid rgba(76, 175, 235, 0.12);
}

.device-popover-body::-webkit-scrollbar-thumb {
    background: linear-gradient(180deg, rgba(76, 202, 255, 0.78), rgba(36, 129, 214, 0.72));
    border: 2px solid rgba(6, 35, 64, 0.58);
    border-radius: 999px;
}

.device-popover-body::-webkit-scrollbar-thumb:hover {
    background: linear-gradient(180deg, rgba(114, 220, 255, 0.92), rgba(52, 158, 236, 0.86));
}

.device-popover-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(88px, auto);
    align-items: center;
    gap: 14px;
    min-height: 38px;
    border-bottom: 1px solid rgba(95, 156, 203, 0.12);
}

.device-popover-name {
    overflow: hidden;
    color: rgba(209, 228, 240, 0.72);
    font-size: 13px;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.device-popover-value {
    display: flex;
    min-width: 0;
    justify-content: flex-end;
}

.device-popover-value > strong {
    color: #23d9ff;
    font-size: 13px;
    font-weight: 800;
    text-align: right;
    overflow-wrap: anywhere;
}

.device-popover-value .el-select,
.device-popover-value .el-input-number {
    width: 116px;
}

.device-popover-value .el-button {
    height: 28px;
}

.device-popover-tag {
    display: inline-flex;
    align-items: center;
    min-height: 24px;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
}

.device-popover-state {
    display: grid;
    min-height: 120px;
    padding: 22px;
    color: rgba(207, 230, 244, 0.78);
    font-size: 13px;
    text-align: center;
    place-items: center;
}

.device-popover-state.error {
    color: #ffb4b4;
}

:deep(.el-switch__label) {
    color: rgba(228, 244, 255, 0.72);
}

:deep(.el-switch) {
    --el-switch-on-color: #49a3ff;
    --el-switch-off-color: rgba(190, 206, 218, 0.68);
    --el-switch-width: 64px;
    --el-switch-height: 28px;
    --el-switch-button-size: 22px;
}

:deep(.el-switch__core) {
    min-width: 64px;
    border-radius: 999px;
}

:deep(.el-switch__core .el-switch__action) {
    width: 22px;
    height: 22px;
}

:deep(.el-input__wrapper),
:deep(.el-input-number .el-input__wrapper),
:deep(.el-select__wrapper) {
    background: rgba(1, 17, 36, 0.64);
    box-shadow: 0 0 0 1px rgba(65, 180, 255, 0.28) inset;
}

:deep(.el-input__inner),
:deep(.el-select__placeholder),
:deep(.el-select__selected-item) {
    color: #dff8ff;
}
</style>
