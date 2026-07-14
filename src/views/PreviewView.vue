<template>
  <main class="preview-page">
    <SceneCanvas
      v-if="project"
      ref="canvasRef"
      :project-id="projectId"
      :scene-data="previewScene"
      mode="view" />
  </main>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import SceneCanvas from '../components/SceneCanvas.vue'
import { getProject, getSceneByProjectId } from '../services/db'
import { sendConfiguredRequest } from '../services/http'
import { data as mockBindingData } from '../mock/data'
import { cloneData, findModelById, normalizeScene } from '../utils/sceneObjects'
import {
  applyProcessedDataToSceneBindings,
  normalizeHttpsConfigData,
  parseHttpsJsonText,
  runHttpsResponseProcessor
} from '../utils/httpsSceneData'

const props = defineProps({
  projectId: {
    type: String,
    required: true
  }
})

const project = ref(null)
const previewScene = ref(null)
const canvasRef = ref(null)
let previewPollingTimer = null
const mockDataPollingIntervalSeconds = 5

function getPreviewSceneStorageKey() {
  return `three-placement-preview:${props.projectId}`
}

function loadPreviewSceneSnapshot() {
  if (typeof window === 'undefined') return null
  try {
    const key = getPreviewSceneStorageKey()
    const text = window.sessionStorage.getItem(key) || window.localStorage.getItem(key)
    if (!text) return null
    const snapshot = JSON.parse(text)
    return snapshot?.projectId === props.projectId ? snapshot : null
  } catch (error) {
    console.warn('Failed to load preview scene snapshot', error)
    return null
  }
}

function clearPreviewPolling() {
  if (previewPollingTimer) {
    clearInterval(previewPollingTimer)
    previewPollingTimer = null
  }
}

function hasRequestValue(value) {
  if (value === undefined) return false
  if (value === null) return true
  if (Array.isArray(value)) return value.length > 0
  if (typeof value === 'object') return Object.keys(value).length > 0
  if (typeof value === 'string') return value.length > 0
  return true
}

function getMockDataRandomOffset() {
  return Math.floor(Math.random() * 100) + 1
}

function createMockBindingData() {
  return mockBindingData
    .filter((item) => item?.dataId && Object.prototype.hasOwnProperty.call(item, 'value'))
    .map((item) => {
      const numericValue = Number(item.value)
      const value = Number.isNaN(numericValue)
        ? item.value
        : numericValue + getMockDataRandomOffset()

      return {
        dataId: `${item.dataId}-${item.dataId}`,
        value
      }
    })
}

function clonePreviewValue(value) {
  return value === undefined ? undefined : cloneData(value)
}

function syncChangedBindingObjectsToCanvas(changes = []) {
  const payloadByObject = new Map()
  changes.forEach((change) => {
    const objectId = String(change.objectId || '').trim()
    const propName = String(change.propName || '').trim()
    if (!objectId || !propName) return
    if (!payloadByObject.has(objectId)) payloadByObject.set(objectId, { id: objectId })
    payloadByObject.get(objectId)[propName] = clonePreviewValue(change.currentValue)
  })

  payloadByObject.forEach((payload, objectId) => {
    if (Object.keys(payload).length <= 1) return
    try {
      canvasRef.value?.setValue(payload)
    } catch (error) {
      const objectData = findModelById(previewScene.value?.models || [], objectId)
      if (objectData) canvasRef.value?.updateSceneObject(cloneData(objectData))
      console.warn('Preview setValue sync failed', error)
    }
  })
}

async function runPreviewDataUpdate() {
  if (!previewScene.value) return
  const config = normalizeHttpsConfigData(previewScene.value.httpsConfig || {})

  try {
    let processedData = []
    if (config.useMockData) {
      processedData = createMockBindingData()
      console.log('Mock binding data', processedData)
    } else {
      if (!config.enabled || !config.url) return
      const headersResult = parseHttpsJsonText(config.headers, 'Headers 参数', {
        objectOnly: true
      })
      if (!headersResult.ok) throw new Error(headersResult.message)
      const queryResult = parseHttpsJsonText(config.query, 'Query 参数', {
        objectOnly: true
      })
      if (!queryResult.ok) throw new Error(queryResult.message)
      const bodyResult = parseHttpsJsonText(config.body, 'Body 参数')
      if (!bodyResult.ok) throw new Error(bodyResult.message)

      const requestOptions = {
        method: config.method === 'POST' ? 'POST' : 'GET',
        url: config.url,
        timeout: 10000
      }
      if (hasRequestValue(headersResult.value)) requestOptions.headers = headersResult.value
      if (hasRequestValue(queryResult.value)) requestOptions.query = queryResult.value
      if (hasRequestValue(bodyResult.value)) requestOptions.body = bodyResult.value

      const responseData = await sendConfiguredRequest(requestOptions)
      processedData = await runHttpsResponseProcessor(responseData, config.processor)
    }

    const bindingChanges = applyProcessedDataToSceneBindings(previewScene.value, processedData)
    syncChangedBindingObjectsToCanvas(bindingChanges)
  } catch (error) {
    console.error('Preview data update failed', error)
  }
}

function startPreviewPolling() {
  clearPreviewPolling()
  const config = normalizeHttpsConfigData(previewScene.value?.httpsConfig || {})
  console.log('Preview data config', {
    enabled: config.enabled,
    useMockData: config.useMockData,
    url: config.url,
    intervalSeconds: config.useMockData ? mockDataPollingIntervalSeconds : config.intervalSeconds
  })
  if (!config.useMockData && (!config.enabled || !config.url)) return

  const intervalSeconds = config.useMockData
    ? mockDataPollingIntervalSeconds
    : config.intervalSeconds

  runPreviewDataUpdate()
  previewPollingTimer = setInterval(runPreviewDataUpdate, intervalSeconds * 1000)
}

onMounted(async () => {
  project.value = await getProject(props.projectId)
  const scene = loadPreviewSceneSnapshot() || await getSceneByProjectId(props.projectId)
  previewScene.value = scene ? normalizeScene(scene) : null
  await nextTick()
  startPreviewPolling()
})

onBeforeUnmount(() => {
  clearPreviewPolling()
})
</script>
