<script setup>
import { computed } from 'vue'

const props = defineProps({
  value: { type: Number, required: true },
  max: { type: Number, required: true },
  color: { type: String, default: 'var(--color-accent)' },
})

const percent = computed(() => (props.max ? (props.value / props.max) * 100 : 0))
</script>

<template>
  <div class="bar" role="progressbar" :aria-valuenow="value" :aria-valuemax="max">
    <div class="fill" :style="{ width: `${percent}%`, background: color }" />
  </div>
</template>

<style scoped>
.bar {
  height: 8px;
  border-radius: 999px;
  background: var(--color-background-mute);
  overflow: hidden;
}
.fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.4s;
}
</style>
