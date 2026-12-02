<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import RarityBadge from '@/components/RarityBadge.vue'
import { achievements, findAchievement, findCategory } from '@/data/achievements'
import { records, loadRecords, saveRecord, deleteRecord, getPhoto } from '@/stores/achievementStore'
import { showToast } from '@/stores/toast'
import { compressImage, today } from '@/utils/image'

const route = useRoute()
const router = useRouter()

const id = computed(() => String(route.params.id))
const acitem = computed(() => findAchievement(id.value))
const category = computed(() => (acitem.value ? findCategory(acitem.value.category) : undefined))
const userRecord = computed(() => records.get(id.value))

// 同じカテゴリの前後の実績
const siblings = computed(() => achievements.filter((a) => a.category === acitem.value?.category))
const index = computed(() => siblings.value.findIndex((a) => a.id === id.value))
const prev = computed(() => siblings.value[index.value - 1])
const next = computed(() => siblings.value[index.value + 1])

// ---- フォーム ----
const date = ref('')
const memo = ref('')
const photoUrl = ref('') // 表示用URL（object URL）
const newPhoto = ref(undefined) // Blob: 新しい写真 / null: 削除 / undefined: 変更なし
const saving = ref(false)
const photoError = ref('')

function setPhotoUrl(blob) {
  if (photoUrl.value) URL.revokeObjectURL(photoUrl.value)
  photoUrl.value = blob ? URL.createObjectURL(blob) : ''
}

// 実績が変わったら（前後移動を含む）フォームを読み込み直す
watch(
  id,
  async (currentId) => {
    await loadRecords()
    const record = records.get(currentId)
    date.value = record?.date || today()
    memo.value = record?.memo ?? ''
    newPhoto.value = undefined
    photoError.value = ''
    setPhotoUrl(null)
    if (record?.hasPhoto) {
      const blob = await getPhoto(currentId)
      if (id.value === currentId) setPhotoUrl(blob)
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => setPhotoUrl(null))

async function handleImage(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  photoError.value = ''
  try {
    const blob = await compressImage(file)
    newPhoto.value = blob
    setPhotoUrl(blob)
  } catch (e) {
    photoError.value = e.message
  }
}

function removePhoto() {
  newPhoto.value = null
  setPhotoUrl(null)
}

const dirty = computed(() => {
  const r = userRecord.value
  if (!r) return true
  return r.date !== date.value || r.memo !== memo.value || newPhoto.value !== undefined
})

async function saveAchievement() {
  if (!acitem.value) return
  const firstTime = !userRecord.value
  saving.value = true
  try {
    await saveRecord({ achievementId: id.value, date: date.value, memo: memo.value }, newPhoto.value)
    newPhoto.value = undefined
    showToast(firstTime ? `🏆 実績解除：${acitem.value.name}` : '保存しました')
  } catch (e) {
    alert('保存に失敗しました: ' + e.message)
  } finally {
    saving.value = false
  }
}

async function cancelAchievement() {
  if (!confirm('解除を取り消しますか？\n日付・写真・メモも削除されます。')) return
  await deleteRecord(id.value)
  date.value = today()
  memo.value = ''
  newPhoto.value = undefined
  setPhotoUrl(null)
  showToast('解除を取り消しました')
}

function goBack() {
  // 一覧から来たときは絞り込み条件を保ったまま戻る
  if (window.history.state?.back) router.back()
  else router.push('/')
}
</script>

<template>
  <div class="page detail">
    <button class="back" @click="goBack">← 一覧へ</button>

    <div v-if="!acitem" class="not-found">
      <p>実績が見つかりませんでした。</p>
      <router-link to="/">一覧へ戻る</router-link>
    </div>

    <template v-else>
      <section class="head" :class="{ unlocked: userRecord }">
        <div class="icon" :style="{ background: category?.color }">{{ category?.icon }}</div>
        <p class="category">{{ category?.name }}</p>
        <h1>{{ acitem.name }}</h1>
        <p v-if="acitem.description" class="description">{{ acitem.description }}</p>
        <RarityBadge :rarity="acitem.rarity" show-label />
        <p class="state">
          <template v-if="userRecord">🏆 解除済み</template>
          <template v-else>🔒 未解除</template>
        </p>
      </section>

      <form class="form" @submit.prevent="saveAchievement">
        <label>
          <span>達成した日</span>
          <input v-model="date" type="date" />
        </label>

        <div class="field">
          <span>写真</span>
          <div v-if="photoUrl" class="photo">
            <img :src="photoUrl" :alt="acitem.name" />
            <button type="button" class="remove-photo" @click="removePhoto">写真を外す</button>
          </div>
          <label class="upload">
            📷 {{ photoUrl ? '写真を変える' : '写真を選ぶ' }}
            <input type="file" accept="image/*" hidden @change="handleImage" />
          </label>
          <p v-if="photoError" class="error">{{ photoError }}</p>
        </div>

        <label>
          <span>メモ</span>
          <textarea v-model="memo" rows="5" placeholder="どうだった？誰と？どんな気持ち？" />
        </label>

        <div class="actions">
          <button type="submit" class="primary" :disabled="saving || !dirty">
            {{ userRecord ? '変更を保存' : '🏆 実績解除！' }}
          </button>
          <button v-if="userRecord" type="button" class="danger" @click="cancelAchievement">
            解除を取り消す
          </button>
        </div>
      </form>

      <nav class="pager">
        <router-link v-if="prev" :to="`/achievement/${prev.id}`" class="prev">← {{ prev.name }}</router-link>
        <span v-else />
        <router-link v-if="next" :to="`/achievement/${next.id}`" class="next">{{ next.name }} →</router-link>
      </nav>
    </template>
  </div>
</template>

<style scoped>
.detail {
  max-width: 640px;
  margin: 0 auto;
}
.back {
  border: none;
  background: none;
  padding: 0.5rem 0;
  color: var(--color-accent);
}
.head {
  text-align: center;
  padding: 1.5rem 1rem;
  border-radius: 16px;
  border: 1px solid var(--color-border);
  background: var(--color-card);
}
.head.unlocked {
  border-color: var(--color-gold);
  background: var(--color-gold-bg);
}
.icon {
  width: 72px;
  height: 72px;
  margin: 0 auto 0.5rem;
  border-radius: 18px;
  display: grid;
  place-items: center;
  font-size: 2.2rem;
  filter: grayscale(0.6) opacity(0.55);
}
.unlocked .icon {
  filter: none;
}
.category {
  color: var(--color-muted);
  font-size: 0.85rem;
}
h1 {
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--color-heading);
  margin: 0.2rem 0 0.4rem;
}
.description {
  margin-bottom: 0.4rem;
}
.state {
  margin-top: 0.5rem;
  font-weight: 700;
}
.unlocked .state {
  color: var(--color-gold-text);
}
.form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-top: 1.5rem;
}
.form label,
.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}
.form label > span,
.field > span {
  font-weight: 600;
  font-size: 0.9rem;
}
.photo {
  position: relative;
}
.photo img {
  width: 100%;
  max-height: 420px;
  object-fit: contain;
  border-radius: 12px;
  background: var(--color-background-mute);
}
.remove-photo {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  font-size: 0.8rem;
}
.upload {
  align-self: flex-start;
  cursor: pointer;
  padding: 0.5rem 1rem;
  border: 1px dashed var(--color-border-hover);
  border-radius: 8px;
}
.actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.primary {
  flex: 1;
  padding: 0.8rem;
  font-size: 1rem;
  font-weight: 700;
  background: var(--color-accent);
  border-color: var(--color-accent);
  color: white;
}
.danger {
  color: #e53935;
}
.error {
  color: #e53935;
  font-size: 0.85rem;
}
.pager {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 2rem;
  font-size: 0.85rem;
}
.pager a {
  max-width: 48%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.not-found {
  text-align: center;
  padding: 3rem 0;
}
</style>
