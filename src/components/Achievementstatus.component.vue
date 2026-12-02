<script setup>
// 解除済み / 未解除 の表示
import { computed } from 'vue'
import { records } from '@/stores/achievementStore'

const props = defineProps({
  acitem: { type: Object, required: true },
})

const userRecord = computed(() => records.get(props.acitem.id))
</script>

<template>
  <div class="status" :class="{ unlocked: userRecord }">
    <template v-if="userRecord">
      <span>🏆 解除済み</span>
      <span v-if="userRecord.date" class="date">{{ userRecord.date.replaceAll('-', '/') }}</span>
      <span v-if="userRecord.hasPhoto" title="写真あり">📷</span>
    </template>
    <span v-else>未解除</span>
  </div>
</template>

<style scoped>
.status {
  display: flex;
  gap: 0.5em;
  align-items: center;
  font-size: 0.8rem;
  color: var(--color-muted);
  white-space: nowrap;
}
.status.unlocked {
  color: var(--color-gold-text);
  font-weight: 600;
}
.date {
  font-weight: normal;
  color: var(--color-muted);
}
</style>
