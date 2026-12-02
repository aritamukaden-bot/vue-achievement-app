<script setup>
// 一覧に並ぶ1枚のカード
import { computed } from 'vue'
import Achievement from '@/components/Achievement.component.vue'
import Achievementstatus from '@/components/Achievementstatus.component.vue'
import RarityBadge from '@/components/RarityBadge.vue'
import { findCategory } from '@/data/achievements'
import { records } from '@/stores/achievementStore'

const props = defineProps({
  acitem: { type: Object, required: true },
})

const category = computed(() => findCategory(props.acitem.category))
const unlocked = computed(() => records.has(props.acitem.id))
</script>

<template>
  <div class="achievement-card" :class="{ unlocked }">
    <div class="icon" :style="{ background: category?.color }">{{ category?.icon }}</div>
    <div class="body">
      <Achievement :acitem="acitem" />
      <div class="meta">
        <RarityBadge :rarity="acitem.rarity" />
        <Achievementstatus :acitem="acitem" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.achievement-card {
  position: relative;
  display: flex;
  gap: 0.8rem;
  align-items: center;
  padding: 0.75rem 0.9rem;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-card);
  transition: transform 0.15s, box-shadow 0.15s;
}
.achievement-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgb(0 0 0 / 0.08);
}
.achievement-card.unlocked {
  border-color: var(--color-gold);
  background: var(--color-gold-bg);
}
.icon {
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 1.2rem;
  filter: grayscale(0.6) opacity(0.55);
}
.unlocked .icon {
  filter: none;
}
.body {
  min-width: 0;
  flex: 1;
}
.meta {
  display: flex;
  gap: 0.8rem;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 0.15rem;
}
</style>
