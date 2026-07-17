import { computed, reactive } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { treeData as mockTreeData } from "../../mock/tree";
import {
    createId,
    flattenModels,
    getDataBindingId,
    getDataBindingValueModeFromId,
    normalizeDataBindingValueMode,
} from "../../utils/sceneObjects";
import { syncDataBindingFieldsForObject } from "../../utils/httpsSceneData";

export function useEditorDataBindings({ activeObject, applyObjectEdit }) {
    const dataDialog = reactive({
        visible: false,
        mode: "add",
        editingId: "",
        form: { displayName: "", propName: "", type: "text", placeholder: "" },
    });
    const deviceDialog = reactive({
        visible: false,
        dataId: "",
        deviceName: "",
        selectedDeviceId: "",
        selectedDevice: null,
        selectedIdentifier: "",
        loading: false,
        current: 1,
        size: 10,
        total: 0,
        records: [],
    });
    const propertyDialog = reactive({
        visible: false,
        device: null,
        selectedIdentifier: "",
        selectedProperty: null,
        propertyName: "",
        current: 1,
        size: 10,
        total: 0,
        records: [],
        allRecords: [],
    });
    const bindingValueModeDialog = reactive({
        visible: false,
        bindingItemId: "",
        device: null,
        property: null,
        mode: "value",
    });
    const mockCommonDeviceInfoRecords = mockTreeData.map((item) => ({
        ...item,
        id: item.id,
        deviceId: item.deviceId || item.id,
        deviceName: item.deviceName || item.name,
        deviceNo: item.deviceNo || item.identifier || item.id,
        dataPropertyList: item.dataPropertyList,
    }));
    const activeDataBindings = computed(() =>
        Array.isArray(activeObject.value?.dataBindings) ? activeObject.value.dataBindings : [],
    );
    const bindingValueModePropertyLabel = computed(() => {
        const property = bindingValueModeDialog.property;
        if (!property) return "";
        return `${property.name || property.propertyName || "-"} / ${property.identifier || "-"}`;
    });

    function resetDataDialogForm() {
        Object.assign(dataDialog.form, {
            displayName: "",
            propName: "",
            type: "text",
            placeholder: "",
        });
    }

    function ensureActiveDataBindings() {
        if (!activeObject.value) return [];
        if (!Array.isArray(activeObject.value.dataBindings)) activeObject.value.dataBindings = [];
        return activeObject.value.dataBindings;
    }

    function openAddDataDialog() {
        dataDialog.mode = "add";
        dataDialog.editingId = "";
        resetDataDialogForm();
        dataDialog.visible = true;
    }

    function openEditDataDialog(item) {
        dataDialog.mode = "edit";
        dataDialog.editingId = item.id;
        dataDialog.form.displayName = item.displayName || "";
        dataDialog.form.propName = item.propName || "";
        dataDialog.form.type = "text";
        dataDialog.form.placeholder = "";
        dataDialog.visible = true;
    }

    function confirmDataDialog() {
        const displayName = dataDialog.form.displayName.trim();
        const propName = dataDialog.form.propName.trim();
        if (!propName) return ElMessage.warning("请填写属性名");
        if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(propName)) {
            return ElMessage.warning("属性名需以字母开头，只能包含英文、数字、下划线或短横线");
        }
        const bindings = ensureActiveDataBindings();
        if (bindings.some((item) => item.propName === propName && item.id !== dataDialog.editingId)) {
            return ElMessage.warning("属性名不能重复");
        }
        const existing = bindings.find((item) => item.id === dataDialog.editingId);
        const payload = {
            id: dataDialog.editingId || createId("data"),
            displayName,
            propName,
            type: "text",
            placeholder: "",
            value: dataDialog.mode === "edit" ? (existing?.value ?? "") : "",
            binding: dataDialog.mode === "edit" ? (existing?.binding ?? null) : null,
        };
        const index = bindings.findIndex((item) => item.id === dataDialog.editingId);
        const previousPropName = index >= 0 ? bindings[index]?.propName : "";
        if (index >= 0) bindings.splice(index, 1, payload);
        else bindings.push(payload);
        syncActiveObjectDataFields([previousPropName]);
        dataDialog.visible = false;
        applyObjectEdit();
    }

    async function deleteDataBinding(item) {
        const label = String(item.displayName || "").trim() || item.propName || "该数据";
        try {
            await ElMessageBox.confirm(`确定删除「${label}」吗？`, "删除确认", {
                confirmButtonText: "删除",
                cancelButtonText: "取消",
                type: "warning",
                confirmButtonClass: "el-button--danger",
            });
        } catch {
            return;
        }
        const bindings = ensureActiveDataBindings();
        const index = bindings.findIndex((binding) => binding.id === item.id);
        if (index === -1) return;
        const previousPropName = bindings[index]?.propName;
        bindings.splice(index, 1);
        syncActiveObjectDataFields([previousPropName]);
        applyObjectEdit();
    }

    function openBindingDeviceDialog(item) {
        deviceDialog.dataId = item.id;
        deviceDialog.current = 1;
        const binding = getExistingPropertyBinding(item);
        deviceDialog.selectedDeviceId = binding?.deviceId || "";
        deviceDialog.selectedDevice = createDeviceFromBinding(binding);
        deviceDialog.selectedIdentifier = binding?.identifier || "";
        propertyDialog.visible = false;
        resetPropertyDialog();
        deviceDialog.visible = true;
        loadDeviceList();
    }

    function formatDataBindingValue(item) {
        const value = item?.value;
        const binding = getExistingPropertyBinding(item);
        if ((value === null || value === undefined || value === "") && binding) {
            const deviceName = binding.deviceName || binding.deviceNo || binding.deviceId || "-";
            const propertyName = binding.propertyName || binding.identifier || "-";
            return `${deviceName} / ${propertyName}`;
        }
        if (value === null || value === undefined || value === "") return "-";
        if (typeof value === "boolean") return value ? "开" : "关";
        if (typeof value === "object") return JSON.stringify(value);
        return String(value);
    }

    function getActiveDataBindingById(id) {
        return ensureActiveDataBindings().find((item) => item.id === id) || null;
    }

    function getExistingPropertyBinding(item) {
        if (!item?.binding?.deviceId || !item?.binding?.identifier) return null;
        const binding = createMinimalBindingFromStoredBinding(item.binding);
        const valueMode =
            normalizeDataBindingValueMode(binding.valueMode) ||
            getDataBindingValueModeFromId(item.id);
        if (valueMode) binding.valueMode = valueMode;
        return binding;
    }

    function createMinimalBindingFromStoredBinding(binding) {
        return {
            deviceId: binding.deviceId,
            deviceName: binding.deviceName,
            deviceNo: binding.deviceNo,
            identifier: binding.identifier,
            propertyId: binding.propertyId,
            propertyName: binding.propertyName,
            valueMode: normalizeDataBindingValueMode(binding.valueMode),
        };
    }

    function createDeviceFromBinding(binding) {
        if (!binding?.deviceId) return null;
        const dataPropertyList = binding.identifier
            ? [
                  {
                      id: binding.propertyId || binding.identifier,
                      name: binding.propertyName || binding.identifier,
                      identifier: binding.identifier,
                  },
              ]
            : [];
        return normalizeDeviceRecord({
            id: binding.deviceId,
            deviceId: binding.deviceId,
            deviceName: binding.deviceName,
            deviceNo: binding.deviceNo,
            dataPropertyList,
        });
    }

    function resetPropertyDialog() {
        Object.assign(propertyDialog, {
            device: null,
            selectedIdentifier: "",
            selectedProperty: null,
            propertyName: "",
            current: 1,
            total: 0,
            records: [],
            allRecords: [],
        });
    }

    function normalizeDeviceRecord(record = {}) {
        return {
            ...record,
            id: record.id || record.deviceId || record.deviceNo || createId("device"),
            deviceName: record.deviceName || record.name || record.alias || "-",
            deviceNo: record.deviceNo || record.code || record.sn || "-",
        };
    }

    function normalizeDevicePropertyList(device = {}) {
        const list = Array.isArray(device.dataPropertyList)
            ? device.dataPropertyList
            : Array.isArray(device.properties)
              ? device.properties
              : [];
        return list
            .map((item, index) => ({
                ...item,
                id: item.id || item.identifier || `property_${index}`,
                name: item.name || item.propertyName || "-",
                identifier: item.identifier || item.code || "",
            }))
            .filter((item) => item.identifier);
    }

    function openPropertyDialogForDevice(device, selectedIdentifier = "") {
        propertyDialog.device = device;
        propertyDialog.selectedIdentifier = selectedIdentifier || "";
        propertyDialog.propertyName = "";
        propertyDialog.current = 1;
        propertyDialog.allRecords = normalizeDevicePropertyList(device);
        propertyDialog.selectedProperty =
            propertyDialog.allRecords.find((item) => item.identifier === selectedIdentifier) || null;
        syncPropertyRecords({ focusSelected: true });
        propertyDialog.visible = true;
    }

    function getFilteredPropertyRecords() {
        const keyword = propertyDialog.propertyName.trim().toLowerCase();
        if (!keyword) return propertyDialog.allRecords;
        return propertyDialog.allRecords.filter((item) =>
            String(item.name || "").toLowerCase().includes(keyword),
        );
    }

    function syncPropertyRecords({ resetPage = false, focusSelected = false } = {}) {
        const records = getFilteredPropertyRecords();
        propertyDialog.total = records.length;
        if (resetPage) propertyDialog.current = 1;
        if (focusSelected && propertyDialog.selectedIdentifier) {
            const selectedIndex = records.findIndex(
                (item) => item.identifier === propertyDialog.selectedIdentifier,
            );
            if (selectedIndex >= 0) {
                propertyDialog.current = Math.floor(selectedIndex / propertyDialog.size) + 1;
            }
        }
        const maxPage = Math.max(Math.ceil(records.length / propertyDialog.size), 1);
        propertyDialog.current = Math.min(Math.max(propertyDialog.current, 1), maxPage);
        const start = (propertyDialog.current - 1) * propertyDialog.size;
        propertyDialog.records = records.slice(start, start + propertyDialog.size);
    }

    function searchDeviceProperties() {
        syncPropertyRecords({ resetPage: true });
    }

    function changePropertyPage(page) {
        propertyDialog.current = page;
        syncPropertyRecords();
    }

    function openDeviceListFromProperty() {
        deviceDialog.selectedDeviceId = propertyDialog.device?.id || "";
        deviceDialog.selectedDevice = propertyDialog.device || null;
        deviceDialog.selectedIdentifier = propertyDialog.selectedIdentifier || "";
        propertyDialog.visible = false;
        deviceDialog.visible = true;
        loadDeviceList();
    }

    function resolveMockDevicePage({ current, size, deviceName = "" } = {}) {
        const pageSize = Math.max(Number(size) || 10, 1);
        const keyword = String(deviceName || "").trim().toLowerCase();
        const records = keyword
            ? mockCommonDeviceInfoRecords.filter((device) =>
                  [device.deviceName, device.deviceNo, device.name, device.code]
                      .filter(Boolean)
                      .some((value) => String(value).toLowerCase().includes(keyword)),
              )
            : mockCommonDeviceInfoRecords;
        const total = records.length;
        const maxPage = Math.max(Math.ceil(total / pageSize), 1);
        const pageNumber = Math.min(Math.max(Number(current) || 1, 1), maxPage);
        const start = (pageNumber - 1) * pageSize;
        return {
            records: records.slice(start, start + pageSize).map(normalizeDeviceRecord),
            total,
            current: pageNumber,
            size: pageSize,
        };
    }

    async function loadDeviceList() {
        if (deviceDialog.loading) return;
        deviceDialog.loading = true;
        try {
            const page = resolveMockDevicePage({
                current: deviceDialog.current,
                size: deviceDialog.size,
                deviceName: deviceDialog.deviceName,
            });
            Object.assign(deviceDialog, page);
            syncSelectedDeviceFromCurrentPage();
        } catch (error) {
            deviceDialog.records = [];
            deviceDialog.total = 0;
            ElMessage.error(error.message || "设备列表加载失败");
        } finally {
            deviceDialog.loading = false;
        }
    }

    function searchDeviceList() {
        deviceDialog.current = 1;
        loadDeviceList();
    }

    function changeDevicePage(page) {
        deviceDialog.current = page;
        loadDeviceList();
    }

    function selectDeviceForBinding(device) {
        deviceDialog.selectedDeviceId = device.id;
        deviceDialog.selectedDevice = device;
        const binding = getExistingPropertyBinding(getActiveDataBindingById(deviceDialog.dataId));
        deviceDialog.selectedIdentifier = binding?.deviceId === device.id ? binding.identifier : "";
    }

    function syncSelectedDeviceFromCurrentPage() {
        if (!deviceDialog.selectedDeviceId) return;
        const matched = deviceDialog.records.find(
            (device) => device.id === deviceDialog.selectedDeviceId,
        );
        if (matched) deviceDialog.selectedDevice = matched;
    }

    function confirmDeviceForBinding() {
        if (!deviceDialog.selectedDevice) return ElMessage.warning("请选择设备");
        deviceDialog.visible = false;
        openPropertyDialogForDevice(deviceDialog.selectedDevice, deviceDialog.selectedIdentifier);
    }

    function selectDeviceProperty(property) {
        if (!activeObject.value || !propertyDialog.device) return;
        propertyDialog.selectedIdentifier = property.identifier;
        propertyDialog.selectedProperty = property;
    }

    function hasPropertyValuesConfig(property) {
        return (
            Object.prototype.hasOwnProperty.call(property || {}, "valuesConfig") &&
            hasMeaningfulValuesConfig(property.valuesConfig)
        );
    }

    function hasMeaningfulValuesConfig(value) {
        if (value === null || value === undefined) return false;
        if (typeof value === "string") {
            const text = value.trim();
            if (!text) return false;
            try {
                return hasMeaningfulValuesConfig(JSON.parse(text));
            } catch {
                return true;
            }
        }
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === "object") return Object.keys(value).length > 0;
        return true;
    }

    function confirmDevicePropertyBinding() {
        if (!activeObject.value || !propertyDialog.device) return;
        const property =
            propertyDialog.selectedProperty ||
            propertyDialog.allRecords.find(
                (item) => item.identifier === propertyDialog.selectedIdentifier,
            );
        if (!property?.identifier) return ElMessage.warning("请选择属性");
        if (hasPropertyValuesConfig(property)) return openBindingValueModeDialog(property);
        applyDevicePropertyBinding(propertyDialog.device, property);
    }

    function openBindingValueModeDialog(property) {
        const binding = getExistingPropertyBinding(getActiveDataBindingById(deviceDialog.dataId));
        bindingValueModeDialog.bindingItemId = deviceDialog.dataId;
        bindingValueModeDialog.device = propertyDialog.device;
        bindingValueModeDialog.property = property;
        bindingValueModeDialog.mode = normalizeDataBindingValueMode(binding?.valueMode) || "value";
        propertyDialog.visible = false;
        bindingValueModeDialog.visible = true;
    }

    function confirmBindingValueModeDialog() {
        const mode = normalizeDataBindingValueMode(bindingValueModeDialog.mode) || "value";
        if (!bindingValueModeDialog.device || !bindingValueModeDialog.property) return;
        applyDevicePropertyBinding(
            bindingValueModeDialog.device,
            bindingValueModeDialog.property,
            mode,
            bindingValueModeDialog.bindingItemId,
        );
    }

    function resetBindingValueModeDialog() {
        Object.assign(bindingValueModeDialog, {
            bindingItemId: "",
            device: null,
            property: null,
            mode: "value",
        });
    }

    function applyDevicePropertyBinding(
        device,
        property,
        valueMode = "",
        bindingItemId = deviceDialog.dataId,
    ) {
        const bindingItem = getActiveDataBindingById(bindingItemId);
        if (!bindingItem) return;
        bindingItem.binding = createMinimalPropertyBinding(device, property, valueMode);
        const nextBindingId = getDataBindingId(bindingItem.binding);
        if (ensureActiveDataBindings().some((item) => item !== bindingItem && item.id === nextBindingId)) {
            return ElMessage.warning("该数据绑定已存在");
        }
        if (nextBindingId) bindingItem.id = nextBindingId;
        syncActiveObjectDataFields();
        propertyDialog.visible = false;
        bindingValueModeDialog.visible = false;
        applyObjectEdit();
    }

    function createMinimalPropertyBinding(device, property, valueMode = "") {
        const binding = {
            deviceId: device.id,
            deviceName: device.deviceName,
            deviceNo: device.deviceNo,
            identifier: property.identifier,
            propertyId: property.id,
            propertyName: property.name,
        };
        const normalizedValueMode = normalizeDataBindingValueMode(valueMode);
        if (normalizedValueMode) binding.valueMode = normalizedValueMode;
        return binding;
    }

    function syncActiveObjectDataFields(previousPropNames = []) {
        if (!activeObject.value) return;
        sanitizeObjectDataBindings(activeObject.value);
        syncDataBindingFieldsForObject(activeObject.value, previousPropNames);
    }

    return {
        dataDialog,
        deviceDialog,
        propertyDialog,
        bindingValueModeDialog,
        bindingValueModePropertyLabel,
        activeDataBindings,
        openAddDataDialog,
        openEditDataDialog,
        confirmDataDialog,
        deleteDataBinding,
        openBindingDeviceDialog,
        formatDataBindingValue,
        searchDeviceList,
        selectDeviceForBinding,
        changeDevicePage,
        confirmDeviceForBinding,
        openDeviceListFromProperty,
        searchDeviceProperties,
        selectDeviceProperty,
        changePropertyPage,
        confirmDevicePropertyBinding,
        confirmBindingValueModeDialog,
        resetBindingValueModeDialog,
    };
}

export function sanitizeDataBindingItem(item) {
    if (!item?.binding) return;
    const valueMode =
        normalizeDataBindingValueMode(item.binding.valueMode) ||
        getDataBindingValueModeFromId(item.id);
    item.binding = {
        deviceId: item.binding.deviceId,
        deviceName: item.binding.deviceName,
        deviceNo: item.binding.deviceNo,
        identifier: item.binding.identifier,
        propertyId: item.binding.propertyId,
        propertyName: item.binding.propertyName,
    };
    if (valueMode) item.binding.valueMode = valueMode;
    const bindingId = getDataBindingId(item.binding);
    if (bindingId) item.id = bindingId;
}

export function sanitizeObjectDataBindings(object) {
    if (!object) return;
    if (Array.isArray(object.dataBindings)) object.dataBindings.forEach(sanitizeDataBindingItem);
    delete object.dataIds;
}

export function sanitizeSceneDataBindings(scene) {
    flattenModels(scene?.models || []).forEach(sanitizeObjectDataBindings);
}
