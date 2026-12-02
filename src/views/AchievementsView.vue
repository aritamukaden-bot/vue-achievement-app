<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Achievementcard from '@/components/Achievementcard.component.vue'
import ProgressBar from '@/components/ProgressBar.vue'
import { achievements, categories, rarityLabels } from '@/data/achievements'
import { records, loaded, loadError, exportBackup, importBackup } from '@/stores/achievementStore'
import { showToast } from '@/stores/toast'
import { today } from '@/utils/image'

const PAGE_SIZE = 60

const route = useRoute()
const router = useRouter()

// ---- 絞り込み条件（URLに残すので、詳細から戻っても条件が消えない） ----
const category = ref(String(route.query.cat ?? ''))
const keyword = ref(String(route.query.q ?? ''))
const status = ref(String(route.query.status ?? 'all')) // all / locked / unlocked
const rarity = ref(Number(route.query.rarity ?? 0)) // 0 = すべて
const sort = ref(String(route.query.sort ?? 'default')) // default / recent / rarity
const visibleCount = ref(Number(route.query.n ?? PAGE_SIZE))

watch([category, keyword, status, rarity, sort], () => {
  visibleCount.value = PAGE_SIZE
})
watch([category, keyword, status, rarity, sort, visibleCount], () => {
  const query = {}
  if (category.value) query.cat = category.value
  if (keyword.value) query.q = keyword.value
  if (status.value !== 'all') query.status = status.value
  if (rarity.value) query.rarity = String(rarity.value)
  if (sort.value !== 'default') query.sort = sort.value
  if (visibleCount.value !== PAGE_SIZE) query.n = String(visibleCount.value)
  router.replace({ query })
})

// ---- 進捗 ----
const unlockedCount = computed(() => achievements.filter((a) => records.has(a.id)).length)
const categoryStats = computed(() =>
  categories.map((c) => {
    const items = achievements.filter((a) => a.category === c.id)
    return { ...c, total: items.length, unlocked: items.filter((a) => records.has(a.id)).length }
  }),
)
const rarityStats = computed(() =>
  [1, 2, 3, 4].map((r) => {
    const items = achievements.filter((a) => a.rarity === r)
    return { rarity: r, total: items.length, unlocked: items.filter((a) => records.has(a.id)).length }
  }),
)

// ---- 絞り込み結果 ----
const filtered = computed(() => {
  const words = keyword.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  let list = achievements.filter((a) => {
    if (category.value && a.category !== category.value) return false
    if (rarity.value && a.rarity !== rarity.value) return false
    const unlocked = records.has(a.id)
    if (status.value === 'locked' && unlocked) return false
    if (status.value === 'unlocked' && !unlocked) return false
    if (words.length) {
      const memo = records.get(a.id)?.memo ?? ''
      const text = `${a.name} ${a.description} ${memo}`.toLowerCase()
      if (!words.every((w) => text.includes(w))) return false
    }
    return true
  })
  if (sort.value === 'recent') {
    const key = (a) => {
      const r = records.get(a.id)
      return r ? `${r.date || '0000-00-00'}-${String(r.updatedAt).padStart(15, '0')}` : ''
    }
    list = [...list].sort((a, b) => key(b).localeCompare(key(a)))
  } else if (sort.value === 'rarity') {
    list = [...list].sort((a, b) => b.rarity - a.rarity)
  }
  return list
})
const visible = computed(() => filtered.value.slice(0, visibleCount.value))

function resetFilters() {
  category.value = ''
  keyword.value = ''
  status.value = 'all'
  rarity.value = 0
  sort.value = 'default'
}

// ---- 今日のおすすめ（未解除からランダムに1つ） ----
function pickRandom() {
  const pool = filtered.value.filter((a) => !records.has(a.id))
  const source = pool.length ? pool : achievements.filter((a) => !records.has(a.id))
  if (!source.length) {
    showToast('すべての実績を解除しています！🎉')
    return
  }
  const pick = source[Math.floor(Math.random() * source.length)]
  router.push(`/achievement/${pick.id}`)
}

// ---- バックアップ ----
const importInput = ref(null)
const busy = ref(false)

async function downloadBackup() {
  busy.value = true
  try {
    const blob = await exportBackup()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `achievements-backup-${today()}.json`
    a.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    alert('書き出しに失敗しました: ' + e.message)
  } finally {
    busy.value = false
  }
}

async function onImport(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  if (!confirm('バックアップを読み込みます。同じ実績の記録は上書きされます。よろしいですか？')) return
  busy.value = true
  try {
    const count = await importBackup(file)
    showToast(`${count}件の記録を読み込みました`)
  } catch (e) {
    alert('読み込みに失敗しました: ' + e.message)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <header class="hero">
      <h1>実績解除</h1>
      <p class="sub">人生でやってみたいこと {{ achievements.length.toLocaleString() }} 個</p>
      <div class="total">
        <span class="count">{{ unlockedCount }}</span>
        <span class="of">/ {{ achievements.length.toLocaleString() }}</span>
        <span class="percent">{{ ((unlockedCount / achievements.length) * 100).toFixed(1) }}%</span>
      </div>
      <ProgressBar :value="unlockedCount" :max="achievements.length" />
      <div class="rarity-stats">
        <button
          v-for="r in rarityStats"
          :key="r.rarity"
          class="rarity-stat"
          :class="[`rarity-${r.rarity}`, { active: rarity === r.rarity }]"
          @click="rarity = rarity === r.rarity ? 0 : r.rarity"
        >
          {{ '★'.repeat(r.rarity) }} {{ rarityLabels[r.rarity] }}
          <b>{{ r.unlocked }}</b>/{{ r.total }}
        </button>
      </div>
      <p v-if="loadError" class="error">{{ loadError }}</p>
    </header>

    <nav class="categories">
      <button class="category" :class="{ active: !category }" @click="category = ''">
        <span class="cat-icon">🏆</span>
        <span class="cat-name">すべて</span>
        <span class="cat-count">{{ unlockedCount }}/{{ achievements.length }}</span>
      </button>
      <button
        v-for="c in categoryStats"
        :key="c.id"
        class="category"
        :class="{ active: category === c.id }"
        @click="category = category === c.id ? '' : c.id"
      >
        <span class="cat-icon">{{ c.icon }}</span>
        <span class="cat-name">{{ c.name }}</span>
        <span class="cat-count">{{ c.unlocked }}/{{ c.total }}</span>
        <ProgressBar :value="c.unlocked" :max="c.total" :color="c.color" />
      </button>
    </nav>

    <div class="filters">
      <input v-model="keyword" type="search" placeholder="🔍 実績名やメモで検索" class="search" />
      <select v-model="status">
        <option value="all">すべての状態</option>
        <option value="locked">未解除</option>
        <option value="unlocked">解除済み</option>
      </select>
      <select v-model.number="rarity">
        <option :value="0">すべてのレア度</option>
        <option v-for="r in [1, 2, 3, 4]" :key="r" :value="r">
          {{ '★'.repeat(r) }} {{ rarityLabels[r] }}
        </option>
      </select>
      <select v-model="sort">
        <option value="default">標準の並び</option>
        <option value="recent">最近解除した順</option>
        <option value="rarity">レア度が高い順</option>
      </select>
      <button class="random" @click="pickRandom">🎲 次の挑戦を選ぶ</button>
    </div>

    <p class="result-count">
      {{ filtered.length.toLocaleString() }} 件
      <button
        v-if="category || keyword || status !== 'all' || rarity || sort !== 'default'"
        class="link"
        @click="resetFilters"
      >
        条件をクリア
      </button>
    </p>

    <p v-if="!loaded" class="empty">読み込み中…</p>
    <p v-else-if="!filtered.length" class="empty">該当する実績がありません</p>
    <div v-else class="list">
      <Achievementcard v-for="acitem in visible" :key="acitem.id" :acitem="acitem" />
    </div>

    <button v-if="visible.length < filtered.length" class="more" @click="visibleCount += PAGE_SIZE">
      もっと見る（残り {{ (filtered.length - visible.length).toLocaleString() }} 件）
    </button>

    <footer class="backup">
      <p>記録はこのブラウザの中にだけ保存されています。機種変更やブラウザのデータ削除に備えて、ときどきバックアップしてください。</p>
      <div class="backup-buttons">
        <button :disabled="busy" @click="downloadBackup">💾 バックアップを書き出す</button>
        <button :disabled="busy" @click="importInput.click()">📂 バックアップを読み込む</button>
        <input ref="importInput" type="file" accept="application/json,.json" hidden @change="onImport" />
      </div>
    </footer>
  </div>
</template>

<style scoped>
.hero {
  text-align: center;
  padding: 1.5rem 0 1rem;
}
.hero h1 {
  font-size: 2rem;
  font-weight: 800;
  color: var(--color-heading);
}
.sub {
  color: var(--color-muted);
  margin-bottom: 0.8rem;
}
.total {
  display: flex;
  justify-content: center;
  align-items: baseline;
  gap: 0.4rem;
  margin-bottom: 0.5rem;
}
.count {
  font-size: 2.4rem;
  font-weight: 800;
  color: var(--color-gold-text);
}
.of {
  color: var(--color-muted);
}
.percent {
  margin-left: 0.5rem;
  font-weight: 600;
}
.rarity-stats {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4rem;
  margin-top: 0.8rem;
}
.rarity-stat {
  font-size: 0.8rem;
  border-radius: 999px;
  padding: 0.2rem 0.7rem;
}
.rarity-stat.active {
  border-color: currentColor;
  background: var(--color-background-mute);
}
.rarity-1 { color: #b0793f; }
.rarity-2 { color: #8a96a3; }
.rarity-3 { color: #d4a017; }
.rarity-4 { color: #6c8cd5; }
.rarity-stat b {
  margin-left: 0.3em;
  color: var(--color-text);
}

.categories {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 0.5rem;
  margin: 1rem 0;
}
.category {
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-areas:
    'icon name'
    'icon count'
    'bar bar';
  column-gap: 0.5rem;
  row-gap: 0.2rem;
  text-align: left;
  padding: 0.5rem 0.7rem;
  border-radius: 10px;
}
.category.active {
  border-color: var(--color-accent);
  box-shadow: 0 0 0 1px var(--color-accent);
}
.cat-icon {
  grid-area: icon;
  font-size: 1.4rem;
  align-self: center;
}
.cat-name {
  grid-area: name;
  font-weight: 600;
  font-size: 0.85rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cat-count {
  grid-area: count;
  font-size: 0.75rem;
  color: var(--color-muted);
}
.category :deep(.bar) {
  grid-area: bar;
  height: 4px;
  margin-top: 0.2rem;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.search {
  flex: 1 1 220px;
}
.random {
  background: var(--color-accent);
  border-color: var(--color-accent);
  color: white;
  font-weight: 600;
}
.result-count {
  margin: 0.8rem 0 0.5rem;
  color: var(--color-muted);
  font-size: 0.85rem;
}
.link {
  border: none;
  background: none;
  color: var(--color-accent);
  padding: 0 0.5rem;
  text-decoration: underline;
}
.list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 0.6rem;
}
.empty {
  text-align: center;
  color: var(--color-muted);
  padding: 3rem 0;
}
.more {
  display: block;
  width: 100%;
  margin-top: 1rem;
  padding: 0.8rem;
}
.error {
  color: #e53935;
  margin-top: 0.5rem;
}
.backup {
  margin-top: 3rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--color-border);
  color: var(--color-muted);
  font-size: 0.8rem;
  text-align: center;
}
.backup-buttons {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.6rem;
}
</style>
