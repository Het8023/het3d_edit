import Dexie from 'dexie'
import { defaultSceneData, defaultSceneProject } from '../defaultScene'
import { createDefaultScene, createId, normalizeSceneModelSources, nowIso } from '../utils/sceneObjects'

export const db = new Dexie('ThreePlacementEditorDB')

db.version(1).stores({
  projects: 'id, name, createdAt, updatedAt',
  scenes: 'id, projectId, updatedAt',
  assets: 'id, type, name, createdAt, updatedAt',
  tags: 'id, name, createdAt'
})

const storeKeyPathCache = new Map()

async function ensureDatabaseOpen() {
  if (!db.isOpen() || db.hasBeenClosed()) {
    await db.open()
  }
}

async function getStoreKeyPath(storeName) {
  if (storeKeyPathCache.has(storeName)) {
    return storeKeyPathCache.get(storeName)
  }

  await ensureDatabaseOpen()
  const nativeDb = db.backendDB()
  const tx = nativeDb.transaction(storeName, 'readonly')
  const keyPath = tx.objectStore(storeName).keyPath
  storeKeyPathCache.set(storeName, keyPath)
  return keyPath
}

function normalizeTags(tags) {
  return Array.isArray(tags) ? Array.from(tags) : []
}

async function putRecord(table, storeName, record) {
  const keyPath = await getStoreKeyPath(storeName)
  if (keyPath) {
    return table.put(record)
  }
  return table.put(record, record.id)
}

async function addRecord(table, storeName, record) {
  const keyPath = await getStoreKeyPath(storeName)
  if (keyPath) {
    return table.add(record)
  }
  return table.add(record, record.id)
}

async function findRecordById(table, id) {
  await ensureDatabaseOpen()
  const direct = await table.get(id)
  if (direct) {
    return { key: id, value: direct }
  }

  const keys = await table.toCollection().primaryKeys()
  const values = await table.toArray()
  const index = values.findIndex((value) => value?.id === id)
  if (index === -1) {
    return null
  }

  return {
    key: keys[index],
    value: values[index]
  }
}

async function updateRecordById(table, storeName, id, patch) {
  await ensureDatabaseOpen()
  const affected = await table.update(id, patch)
  if (affected > 0) {
    return affected
  }

  const found = await findRecordById(table, id)
  if (!found) {
    return 0
  }

  const merged = {
    ...found.value,
    ...patch,
    id: found.value.id || id
  }
  const keyPath = await getStoreKeyPath(storeName)
  if (keyPath) {
    await table.put(merged)
  } else {
    await table.put(merged, found.key)
  }
  return 1
}

async function deleteRecordById(table, id) {
  const found = await findRecordById(table, id)
  if (!found) return
  await table.delete(found.key)
}

export async function ensureSeedData() {
  await ensureDatabaseOpen()
  const count = await db.projects.count()
  if (count > 0) return

  await seedDefaultSceneProject()
}

export async function deleteLocalDatabase() {
  await db.delete({ disableAutoOpen: false })
  storeKeyPathCache.clear()
  await db.open()
}

function cloneRecord(record) {
  return JSON.parse(JSON.stringify(record))
}

async function seedDefaultSceneProject() {
  await ensureDatabaseOpen()
  const project = cloneRecord(defaultSceneProject)
  const scene = normalizeSceneModelSources(cloneRecord(defaultSceneData))

  await db.transaction('rw', db.projects, db.scenes, async () => {
    await addRecord(db.projects, 'projects', project)
    await addRecord(db.scenes, 'scenes', scene)
  })
}

export async function createProject({ name, tags = [] }) {
  await ensureDatabaseOpen()
  const projectId = createId('project')
  const sceneId = createId('scene')
  const now = nowIso()
  const project = {
    id: projectId,
    name: name || '未命名场景',
    tags: normalizeTags(tags),
    thumbnail: '',
    sceneId,
    createdAt: now,
    updatedAt: now
  }
  const scene = createDefaultScene(projectId, sceneId)

  await db.transaction('rw', db.projects, db.scenes, async () => {
    await addRecord(db.projects, 'projects', project)
    await addRecord(db.scenes, 'scenes', scene)
  })

  return project
}

export async function listProjects() {
  await ensureDatabaseOpen()
  return db.projects.orderBy('updatedAt').reverse().toArray()
}

export async function getProject(projectId) {
  const found = await findRecordById(db.projects, projectId)
  return found?.value
}

export async function updateProject(projectId, patch) {
  const payload = {
    ...patch,
    updatedAt: nowIso()
  }
  if ('tags' in payload) {
    payload.tags = normalizeTags(payload.tags)
  }

  await updateRecordById(db.projects, 'projects', projectId, {
    ...payload
  })
  return getProject(projectId)
}

export async function deleteProject(projectId) {
  const project = await getProject(projectId)
  if (!project) return

  await db.transaction('rw', db.projects, db.scenes, async () => {
    await deleteRecordById(db.projects, projectId)
    if (project.sceneId) {
      await deleteRecordById(db.scenes, project.sceneId)
    }
  })
}

export async function getSceneByProjectId(projectId) {
  await ensureDatabaseOpen()
  return db.scenes.where('projectId').equals(projectId).first()
}

export async function getSceneById(sceneId) {
  const found = await findRecordById(db.scenes, sceneId)
  return found?.value
}

export async function saveScene(scene, thumbnail = '') {
  await ensureDatabaseOpen()
  const updatedAt = nowIso()
  const scenePayload = normalizeSceneModelSources({
    ...scene,
    updatedAt
  })

  await db.transaction('rw', db.projects, db.scenes, async () => {
    await putRecord(db.scenes, 'scenes', scenePayload)
    const projectPatch = { updatedAt }
    if (thumbnail) {
      projectPatch.thumbnail = thumbnail
    }
    await updateRecordById(db.projects, 'projects', scene.projectId, projectPatch)
  })

  return scenePayload
}

export async function addAsset(asset) {
  const now = nowIso()
  const payload = {
    ...asset,
    id: asset.id || createId('asset'),
    createdAt: asset.createdAt || now,
    updatedAt: now
  }
  await putRecord(db.assets, 'assets', payload)
  return payload
}

export async function getAsset(assetId) {
  const found = await findRecordById(db.assets, assetId)
  return found?.value
}
