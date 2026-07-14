<template>
    <div class="model-groups icon-groups">
        <section v-for="group in iconGroups" :key="group.name" class="model-group icon-group">
            <button class="model-group-header" @click="toggleGroup(group.name)">
                <span>
                    <el-icon :class="{ expanded: isExpanded(group.name) }">
                        <ArrowRight />
                    </el-icon>
                    {{ group.name }}
                </span>
                <em>{{ group.children.length }}</em>
            </button>
            <div v-show="isExpanded(group.name)" class="resource-list icon-resource-list">
                <button
                    v-for="resource in group.children"
                    :key="resource.id"
                    class="resource-item icon-resource-item"
                    draggable="true"
                    @dragstart="$emit('drag-start', $event, resource)"
                    @click="$emit('add-resource', resource)">
                    <span class="resource-icon" :style="{ color: resource.color }">
                        <el-icon>
                            <component :is="getResourceIcon(resource)" />
                        </el-icon>
                    </span>
                    <span>{{ resource.name }}</span>
                </button>
            </div>
        </section>
    </div>
</template>

<script setup>
import {
    RiAlarmWarningFill as AlarmWarningIcon,
    RiArrowRightSLine as ArrowRight,
    RiBatteryChargeLine as PowerIcon,
    RiCameraLine as CameraIcon,
    RiCarLine as CarIcon,
    RiDoorOpenLine as DoorIcon,
    RiFireLine as FireIcon,
    RiInformationFill as InformationIcon,
    RiLightbulbLine as LightIcon,
    RiMapPin2Fill as MapPinIcon,
    RiTempHotLine as TemperatureIcon,
    RiUserLocationLine as UserIcon,
    RiWaterFlashLine as WaterIcon,
    RiWifiLine as WifiIcon,
} from "@remixicon/vue";

const props = defineProps({
    iconGroups: {
        type: Array,
        default: () => [],
    },
    expandedGroupIds: {
        type: Array,
        default: () => [],
    },
});

const emit = defineEmits(["update:expandedGroupIds", "drag-start", "add-resource"]);

const resourceIconMap = {
    AlarmWarning: AlarmWarningIcon,
    Camera: CameraIcon,
    Car: CarIcon,
    Door: DoorIcon,
    Fire: FireIcon,
    Information: InformationIcon,
    Light: LightIcon,
    MapPin: MapPinIcon,
    Power: PowerIcon,
    Temperature: TemperatureIcon,
    User: UserIcon,
    Water: WaterIcon,
    Wifi: WifiIcon,
};

function isExpanded(groupName) {
    return props.expandedGroupIds.includes(groupName);
}

function toggleGroup(groupName) {
    emit(
        "update:expandedGroupIds",
        isExpanded(groupName)
            ? props.expandedGroupIds.filter((name) => name !== groupName)
            : [...props.expandedGroupIds, groupName],
    );
}

function getResourceIcon(resource) {
    return resourceIconMap[resource.remixIcon] || MapPinIcon;
}
</script>
