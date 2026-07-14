<template>
  <main class="home-page">
    <header class="home-header">
      <div>
        <p class="eyebrow">Local IndexedDB</p>
        <h1>3D 场景项目</h1>
      </div>
      <div class="home-actions">
        <el-button type="primary" :icon="Plus" @click="openCreateDialog">新增场景</el-button>
        <el-button type="danger" plain :icon="Delete" @click="confirmDeleteLocalDatabase">
          删除本地数据库
        </el-button>
      </div>
    </header>

    <section class="filter-bar">
      <el-input v-model="keyword" :prefix-icon="Search" clearable placeholder="按场景名称搜索" />
      <el-select v-model="tagFilter" clearable placeholder="按标签筛选">
        <el-option v-for="tag in allTags" :key="tag" :label="tag" :value="tag" />
      </el-select>
      <el-select v-model="sortBy" placeholder="排序">
        <el-option label="更新时间" value="updatedAt" />
        <el-option label="创建时间" value="createdAt" />
        <el-option label="名称" value="name" />
      </el-select>
    </section>

    <section v-if="filteredProjects.length" class="project-grid">
      <article v-for="project in filteredProjects" :key="project.id" class="project-card">
        <div class="thumbnail">
          <img v-if="project.thumbnail" :src="project.thumbnail" :alt="project.name" />
          <div v-else class="thumbnail-fallback">
            <el-icon><Box /></el-icon>
          </div>
          <div class="card-actions">
            <el-button size="small" type="primary" :icon="View" @click="openEditor(project)">查看</el-button>
            <el-button size="small" :icon="Edit" @click="openEditDialog(project)">编辑</el-button>
            <el-button size="small" :icon="Monitor" @click="openPreview(project)">预览</el-button>
            <el-button size="small" type="danger" :icon="Delete" @click="confirmDelete(project)">删除</el-button>
          </div>
        </div>
        <div class="project-body">
          <h2>{{ project.name }}</h2>
          <div class="tag-row">
            <el-tag v-for="tag in project.tags" :key="tag" size="small">{{ tag }}</el-tag>
            <span v-if="!project.tags?.length" class="muted">无标签</span>
          </div>
          <p class="updated">更新于 {{ formatTime(project.updatedAt) }}</p>
        </div>
      </article>
    </section>

    <el-empty v-else description="暂无匹配场景" />

    <ProjectDialog
      v-model="projectDialog.visible"
      :mode="projectDialog.mode"
      :form="projectForm"
      :all-tags="allTags"
      @submit="submitProject" />
  </main>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  RiAddLine as Plus,
  RiBox3Line as Box,
  RiComputerLine as Monitor,
  RiDeleteBinLine as Delete,
  RiEditLine as Edit,
  RiEyeLine as View,
  RiSearchLine as Search
} from '@remixicon/vue'
import {
  createProject,
  deleteLocalDatabase,
  deleteProject,
  ensureSeedData,
  listProjects,
  updateProject
} from '../services/db'
import ProjectDialog from '../components/home/ProjectDialog.vue'

const router = useRouter()
const projects = ref([])
const keyword = ref('')
const tagFilter = ref('')
const sortBy = ref('updatedAt')

const projectDialog = reactive({
  visible: false,
  mode: 'create',
  projectId: ''
})

const projectForm = reactive({
  name: '',
  tags: []
})

const allTags = computed(() => {
  return [...new Set(projects.value.flatMap((project) => project.tags || []))].sort()
})

const filteredProjects = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  const list = projects.value.filter((project) => {
    const matchName = !query || project.name.toLowerCase().includes(query)
    const matchTag = !tagFilter.value || project.tags?.includes(tagFilter.value)
    return matchName && matchTag
  })

  return [...list].sort((a, b) => {
    if (sortBy.value === 'name') return a.name.localeCompare(b.name, 'zh-CN')
    return new Date(b[sortBy.value]).getTime() - new Date(a[sortBy.value]).getTime()
  })
})

onMounted(async () => {
  await ensureSeedData()
  await refreshProjects()
})

async function refreshProjects() {
  projects.value = await listProjects()
}

function openCreateDialog() {
  projectDialog.visible = true
  projectDialog.mode = 'create'
  projectDialog.projectId = ''
  projectForm.name = '新增场景'
  projectForm.tags = []
}

function openEditDialog(project) {
  projectDialog.visible = true
  projectDialog.mode = 'edit'
  projectDialog.projectId = project.id
  projectForm.name = project.name
  projectForm.tags = [...(project.tags || [])]
}

async function submitProject() {
  if (!projectForm.name.trim()) {
    ElMessage.warning('请输入场景名称')
    return
  }

  try {
    if (projectDialog.mode === 'create') {
      const project = await createProject({
        name: projectForm.name.trim(),
        tags: projectForm.tags
      })
      projectDialog.visible = false
      await refreshProjects()
      router.push({ name: 'editor', params: { projectId: project.id } })
      return
    }

    await updateProject(projectDialog.projectId, {
      name: projectForm.name.trim(),
      tags: projectForm.tags
    })
    projectDialog.visible = false
    await refreshProjects()
    ElMessage.success('项目信息已更新')
  } catch (error) {
    const message = error?.message || '未知错误'
    console.error(`项目保存失败：${error?.name || 'Error'} - ${message}`, error)
    ElMessage.error(`项目保存失败：${message}`)
  }
}

function openEditor(project) {
  router.push({ name: 'editor', params: { projectId: project.id } })
}

function openPreview(project) {
  const previewRoute = router.resolve({ name: 'preview', params: { projectId: project.id } })
  const previewWindow = window.open(previewRoute.href, '_blank')
  if (previewWindow) {
    previewWindow.opener = null
  } else {
    router.push({ name: 'preview', params: { projectId: project.id } })
  }
}

async function confirmDelete(project) {
  await ElMessageBox.confirm(`确认删除“${project.name}”及其场景数据？`, '删除确认', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning'
  })
  await deleteProject(project.id)
  await refreshProjects()
  ElMessage.success('项目已删除')
}

async function confirmDeleteLocalDatabase() {
  try {
    await ElMessageBox.confirm(
      '确认删除本地 IndexedDB 中的项目、场景和模型资源？删除后会重新写入默认场景。',
      '删除本地数据库',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
  } catch {
    return
  }

  try {
    await deleteLocalDatabase()
    await ensureSeedData()
    keyword.value = ''
    tagFilter.value = ''
    await refreshProjects()
    ElMessage.success('本地数据库已删除并恢复默认场景')
  } catch (error) {
    const message = error?.message || '未知错误'
    console.error(`本地数据库删除失败：${error?.name || 'Error'} - ${message}`, error)
    ElMessage.error(`本地数据库删除失败：${message}`)
  }
}

function formatTime(value) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}
</script>
