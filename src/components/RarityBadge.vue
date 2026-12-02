<script setup>
import { rarityLabels } from '@/data/achievements'

defineProps({
  rarity: { type: Number, required: true },
  showLabel: { type: Boolean, default: false },
})
</script>

<template>
  <span class="rarity" :class="`rarity-${rarity}`" :title="rarityLabels[rarity]">
    {{ '★'.repeat(rarity) }}<span v-if="showLabel" class="label">{{ rarityLabels[rarity] }}</span>
  </span>
</template>

<style scoped>
.rarity {
  font-size: 0.75rem;
  letter-spacing: 0.05em;
  white-space: nowrap;
}
.label {
  margin-left: 0.4em;
  letter-spacing: 0;
}
.rarity-1 { color: #b0793f; }
.rarity-2 { color: #8a96a3; }
.rarity-3 { color: #d4a017; }
.rarity-4 { color: #6c8cd5; }
</style>
