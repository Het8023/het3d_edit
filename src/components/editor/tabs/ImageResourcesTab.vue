<template>
    <div class="resource-list">
        <button
            v-for="resource in imageResources"
            :key="resource.id"
            class="resource-item"
            draggable="true"
            @dragstart="$emit('drag-start', $event, resource)"
            @click="$emit('add-resource', resource)">
            <span class="resource-swatch" :style="{ background: resource.color }"></span>
            <span>{{ resource.name }}</span>
        </button>
    </div>
</template>

<script setup>
defineProps({
    imageResources: {
        type: Array,
        default: () => [],
    },
});

defineEmits(["drag-start", "add-resource"]);
</script>
