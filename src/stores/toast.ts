import { ref } from 'vue'

/** 画面下に一瞬出るお知らせ */
export const toastMessage = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

export function showToast(message: string, ms = 2500) {
  toastMessage.value = message
  clearTimeout(timer)
  timer = setTimeout(() => (toastMessage.value = ''), ms)
}
