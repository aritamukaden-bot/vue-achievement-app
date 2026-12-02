<script setup>
// 実績の名前（詳細画面へのリンク）
defineProps({
  acitem: { type: Object, required: true },
})
</script>

<template>
  <router-link :to="`/achievement/${acitem.id}`" class="achievement-name">
    {{ acitem.name }}
  </router-link>
</template>

<style scoped>
.achievement-name {
  color: var(--color-heading);
  font-weight: 600;
  padding: 0;
}
/* カード全体をクリックできるようにする */
.achievement-name::after {
  content: '';
  position: absolute;
  inset: 0;
}
</style>
