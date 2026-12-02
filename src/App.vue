<script setup>
import { loadRecords } from '@/stores/achievementStore'
import { toastMessage } from '@/stores/toast'

loadRecords()
</script>

<template>
  <router-view />
  <Transition name="toast">
    <div v-if="toastMessage" class="toast" role="status">{{ toastMessage }}</div>
  </Transition>
</template>

<style scoped>
.toast {
  position: fixed;
  left: 50%;
  bottom: 1.5rem;
  transform: translateX(-50%);
  max-width: calc(100% - 2rem);
  padding: 0.8rem 1.4rem;
  border-radius: 999px;
  background: #222;
  color: #fff;
  font-weight: 600;
  box-shadow: 0 6px 20px rgb(0 0 0 / 0.25);
  z-index: 10;
}
.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.25s, transform 0.25s;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, 10px);
}
</style>
