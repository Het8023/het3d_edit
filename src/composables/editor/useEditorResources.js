import { computed, ref } from "vue";
import {
    cloneData,
    iconResources,
    imageResources,
    localModelResources,
    primitiveResources,
} from "../../utils/sceneObjects";

export function useEditorResources({ canvasRef, markDirty }) {
    const activeTab = ref("tree");
    const modelGroups = ref([
        { id: "default_primitives", name: "默认模型", children: cloneData(primitiveResources) },
        {
            id: "local_glb_models",
            name: "本地模型",
            readonly: true,
            children: cloneData(localModelResources),
        },
    ]);
    const expandedModelGroupIds = ref(["default_primitives", "local_glb_models"]);
    const expandedIconGroupIds = ref(["基础标记", "安防告警", "设备设施"]);
    const iconGroups = computed(() => {
        const groups = new Map();
        iconResources.forEach((resource) => {
            const groupName = resource.category || "未分类";
            if (!groups.has(groupName)) groups.set(groupName, { name: groupName, children: [] });
            groups.get(groupName).children.push(resource);
        });
        return Array.from(groups.values());
    });

    function startDrag(event, resource) {
        event.dataTransfer.effectAllowed = "copy";
        event.dataTransfer.setData("application/x-scene-resource", JSON.stringify(resource));
    }

    async function addResource(resource) {
        await canvasRef.value?.addObjectFromResource(resource);
        markDirty();
    }

    function addModelGroup() {
        const index = modelGroups.value.length + 1;
        const group = {
            id: `model_group_${Date.now()}`,
            name: `模型组 ${index}`,
            children: [],
        };
        modelGroups.value.push(group);
        expandedModelGroupIds.value = [...expandedModelGroupIds.value, group.id];
    }

    function addModelToGroup(groupId) {
        const group = modelGroups.value.find((item) => item.id === groupId);
        if (!group || group.readonly) return;
        const index = group.children.length + 1;
        group.children.push({
            id: `custom_model_${Date.now()}_${index}`,
            name: `新模型 ${index}`,
            type: "box",
            icon: "Cube",
        });
    }

    return {
        activeTab,
        modelGroups,
        expandedModelGroupIds,
        expandedIconGroupIds,
        iconGroups,
        imageResources,
        startDrag,
        addResource,
        addModelGroup,
        addModelToGroup,
    };
}
