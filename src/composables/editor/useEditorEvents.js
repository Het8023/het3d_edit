import { computed, reactive } from "vue";
import { createId } from "../../utils/sceneObjects";

export function useEditorEvents({ activeObject, applyObjectEdit }) {
    const eventCodeDialog = reactive({
        visible: false,
        eventId: "",
        title: "事件代码",
        description: "",
        value: "",
        objectOnly: false,
        language: "javascript",
    });
    const eventTriggerOptions = [
        { label: "鼠标左键单击事件", value: "leftClick" },
        { label: "鼠标左键双击事件", value: "leftDoubleClick" },
        { label: "值变化事件", value: "valueChange" },
    ];
    const eventActionOptions = [
        { label: "执行自定义函数", value: "customFunction" },
        { label: "设备弹窗", value: "devicePopover" },
        { label: "模型展开", value: "modelExplode" },
        { label: "动画控制", value: "animationControl" },
    ];
    const devicePopoverModeOptions = [
        { label: "普通弹窗", value: "floating" },
        { label: "内置弹窗", value: "builtIn" },
    ];
    const activeObjectEvents = computed(() => {
        const events = Array.isArray(activeObject.value?.events) ? activeObject.value.events : [];
        normalizeObjectEventNames(events);
        return events;
    });

    function defaultObjectEventCode() {
        return `console.log("对象点击事件", context)`;
    }

    function normalizeObjectEventNames(events = []) {
        events.forEach((eventItem, index) => {
            eventItem.name = `事件${index + 1}`;
            if (eventItem.actionType === "devicePopover") {
                eventItem.popoverMode = ["floating", "builtIn"].includes(eventItem.popoverMode)
                    ? eventItem.popoverMode
                    : "floating";
            }
            if (eventItem.actionType === "modelExplode") {
                const explodeConfig = normalizeExplodeConfig(eventItem.explodeConfig);
                if (JSON.stringify(eventItem.explodeConfig) !== JSON.stringify(explodeConfig)) {
                    eventItem.explodeConfig = explodeConfig;
                }
            }
            if (eventItem.actionType === "animationControl") {
                const targetObjectId = String(
                    eventItem.animationControl?.targetObjectId || "",
                ).trim();
                const currentKeys = Object.keys(eventItem.animationControl || {});
                if (
                    currentKeys.length !== 1 ||
                    currentKeys[0] !== "targetObjectId" ||
                    eventItem.animationControl?.targetObjectId !== targetObjectId
                ) {
                    eventItem.animationControl = { targetObjectId };
                }
            }
        });
    }

    function normalizeExplodeConfig(config = {}) {
        const source = config && typeof config === "object" && !Array.isArray(config) ? config : {};
        return {
            targetIds: typeof source.targetIds === "string" ? source.targetIds : "",
            targets: Array.isArray(source.targets) ? source.targets : [],
            direction: ["up", "down", "both", "custom"].includes(source.direction)
                ? source.direction
                : "up",
            spacing: Number.isFinite(Number(source.spacing)) ? Number(source.spacing) : 2,
            duration: Number.isFinite(Number(source.duration)) ? Number(source.duration) : 800,
            easing: source.easing || "linear",
            toggle: source.toggle !== false,
            offset: {
                x: Number(source.offset?.x) || 0,
                y: Number(source.offset?.y) || 0,
                z: Number(source.offset?.z) || 0,
            },
        };
    }

    function createDefaultObjectEvent(index = 0) {
        return {
            id: createId("event"),
            name: `事件${index + 1}`,
            triggerType: "leftClick",
            actionType: "customFunction",
            code: defaultObjectEventCode(),
        };
    }

    function ensureActiveObjectEvents() {
        if (!activeObject.value) return [];
        if (!Array.isArray(activeObject.value.events)) activeObject.value.events = [];
        normalizeObjectEventNames(activeObject.value.events);
        return activeObject.value.events;
    }

    function addObjectEvent() {
        const events = ensureActiveObjectEvents();
        events.push(createDefaultObjectEvent(events.length));
        normalizeObjectEventNames(events);
        applyObjectEdit();
    }

    function applyObjectEventEdit() {
        normalizeObjectEventNames(ensureActiveObjectEvents());
        applyObjectEdit();
    }

    function deleteObjectEvent(eventItem) {
        const events = ensureActiveObjectEvents();
        const index = events.findIndex((item) => item.id === eventItem.id);
        if (index === -1) return;
        events.splice(index, 1);
        normalizeObjectEventNames(events);
        applyObjectEdit();
    }

    function openEventCodeEditor(eventItem) {
        eventCodeDialog.eventId = eventItem.id;
        eventCodeDialog.description =
            "编写当前事件执行的 JavaScript。context 中包含 object、object3d、event、scene、camera、controls、BABYLON 和 het3d；值变化明细在 context.trigger.changes。";
        eventCodeDialog.value = eventItem.code || defaultObjectEventCode();
        eventCodeDialog.visible = true;
    }

    function confirmEventCodeEditor(value) {
        const eventItem = ensureActiveObjectEvents().find(
            (item) => item.id === eventCodeDialog.eventId,
        );
        if (!eventItem) return;
        eventItem.code = value;
        eventCodeDialog.visible = false;
        applyObjectEdit();
    }

    return {
        eventCodeDialog,
        eventTriggerOptions,
        eventActionOptions,
        devicePopoverModeOptions,
        activeObjectEvents,
        addObjectEvent,
        applyObjectEventEdit,
        deleteObjectEvent,
        openEventCodeEditor,
        confirmEventCodeEditor,
    };
}
