import { createRouter, createWebHistory } from 'vue-router'
import AchievementsView from '../views/AchievementsView.vue'
import AchievementDetail from '../views/AchievementDetail.vue'

const router = createRouter({
  history: createWebHistory(),

  routes: [
    {
      path: '/',
      name: 'Achievements',
      component: AchievementsView,
    },
    {
      path: '/achievement/:id',
      name: 'AchievementDetail',
      component: AchievementDetail,
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],

  // 戻るときは元のスクロール位置へ、それ以外はページの先頭へ
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.path === from.path) return false
    return { top: 0 }
  },
})

export default router
