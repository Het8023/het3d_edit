<template>
  <el-dialog
    v-model="visible"
    :title="title"
    width="760px"
    class="json-code-dialog"
    append-to-body
    @opened="handleOpened"
  >
    <div class="json-code-dialog__body">
      <p v-if="description">{{ description }}</p>
      <div ref="editorHostRef" class="json-code-dialog__editor"></div>
    </div>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button v-if="language === 'json'" @click="formatJson">格式化</el-button>
      <el-button type="primary" @click="confirmCode">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import * as monaco from 'monaco-editor/esm/vs/editor/editor.main.js'
import { jsonDefaults } from 'monaco-editor/esm/vs/language/json/monaco.contribution'
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker'
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker'

if (typeof self !== 'undefined') {
  self.MonacoEnvironment = {
    getWorker(_, label) {
      if (label === 'json') return new jsonWorker()
      if (['javascript', 'typescript'].includes(label)) return new tsWorker()
      return new editorWorker()
    }
  }
}

jsonDefaults.setDiagnosticsOptions({
  validate: true,
  allowComments: false,
  trailingCommas: 'error',
  enableSchemaRequest: false
})

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: 'JSON 编辑器'
  },
  description: {
    type: String,
    default: ''
  },
  value: {
    type: String,
    default: '{}'
  },
  objectOnly: {
    type: Boolean,
    default: false
  },
  language: {
    type: String,
    default: 'json'
  }
})

const emit = defineEmits(['update:modelValue', 'confirm'])

const editorHostRef = ref(null)
const draft = ref('{}')
let editor = null

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

watch(
  () => props.modelValue,
  async (isVisible) => {
    if (!isVisible) return
    draft.value = normalizeEditorValue(props.value)
    await nextTick()
    mountOrUpdateEditor()
  }
)

watch(
  () => props.value,
  (value) => {
    if (!props.modelValue) return
    const nextValue = normalizeEditorValue(value)
    draft.value = nextValue
    setEditorText(nextValue)
  }
)

watch(
  () => props.language,
  () => {
    if (!props.modelValue) return
    setEditorLanguage()
  }
)

onBeforeUnmount(() => {
  editor?.dispose()
  editor = null
})

function normalizeEditorValue(value) {
  if (typeof value === 'string' && value.trim()) return value
  return props.language === 'javascript' ? defaultJavaScriptFunction() : '{}'
}

function handleOpened() {
  mountOrUpdateEditor()
  focusEditor()
}

function mountOrUpdateEditor() {
  if (!editorHostRef.value) return
  if (editor) {
    setEditorText(draft.value)
    setEditorLanguage()
    editor.layout()
    focusEditor()
    return
  }

  editor = monaco.editor.create(editorHostRef.value, {
    value: draft.value,
    language: props.language,
    theme: 'vs-dark',
    readOnly: false,
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    tabSize: 2,
    insertSpaces: true,
    formatOnPaste: true,
    formatOnType: true,
    contextmenu: true,
    wordWrap: 'on',
    lineNumbersMinChars: 3,
    folding: true,
    bracketPairColorization: { enabled: true },
    guides: { bracketPairs: true, indentation: true },
    quickSuggestions: true,
    suggestOnTriggerCharacters: true,
    parameterHints: { enabled: true },
    autoClosingBrackets: 'always',
    autoClosingQuotes: 'always',
    renderLineHighlight: 'all',
    fixedOverflowWidgets: true,
    overviewRulerBorder: false
  })

  editor.onDidChangeModelContent(() => {
    draft.value = editor?.getValue() || ''
  })
  focusEditor()
}

function setEditorText(value) {
  if (!editor) return
  if (editor.getValue() === value) return
  editor.setValue(value)
}

function setEditorLanguage() {
  const model = editor?.getModel()
  if (!model) return
  monaco.editor.setModelLanguage(model, props.language)
}

function getEditorText() {
  return editor?.getValue() ?? draft.value
}

function parseDraft() {
  const raw = String(getEditorText() || '').trim()
  if (props.language === 'javascript') {
    return { ok: true, value: raw || defaultJavaScriptFunction() }
  }

  if (!raw) return { ok: true, value: {} }
  try {
    const value = JSON.parse(raw)
    if (props.objectOnly && (!value || typeof value !== 'object' || Array.isArray(value))) {
      return { ok: false, message: `${props.title} 需要是 JSON 对象` }
    }
    return { ok: true, value }
  } catch (error) {
    return { ok: false, message: `${props.title} JSON 错误：${error.message}` }
  }
}

function defaultJavaScriptFunction() {
  return `function handleMessage(e) {
  return []
}`
}

function formatJson() {
  const result = parseDraft()
  if (!result.ok) {
    ElMessage.warning(result.message)
    return
  }
  const formatted = JSON.stringify(result.value, null, 2)
  draft.value = formatted
  setEditorText(formatted)
}

function confirmCode() {
  const result = parseDraft()
  if (!result.ok) {
    ElMessage.warning(result.message)
    return
  }
  emit(
    'confirm',
    props.language === 'javascript' ? result.value : JSON.stringify(result.value, null, 2)
  )
  visible.value = false
}

function focusEditor() {
  nextTick(() => {
    editor?.focus()
  })
}
</script>

<style scoped>
.json-code-dialog__body {
  display: grid;
  gap: 10px;
}

.json-code-dialog__body p {
  margin: 0;
  color: #566274;
  font-size: 12px;
  line-height: 1.5;
}

.json-code-dialog__editor {
  height: 440px;
  overflow: hidden;
  border: 1px solid #253044;
  border-radius: 6px;
}

:deep(.el-dialog__body) {
  padding-top: 6px;
}
</style>
