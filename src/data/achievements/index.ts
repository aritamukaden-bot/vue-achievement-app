import type { Achievement, Rarity } from './helpers'
import { travel } from './travel'
import { food } from './food'
import { nature } from './nature'
import { sports } from './sports'
import { culture } from './culture'
import { learning } from './learning'
import { work } from './work'
import { people } from './people'
import { life } from './life'
import { challenge } from './challenge'
import { season } from './season'
import { small } from './small'

export type { Achievement, Rarity }

export interface Category {
  id: string
  name: string
  icon: string
  color: string
}

/** カテゴリ一覧（この順番で画面に並びます） */
export const categories: Category[] = [
  { id: 'small', name: '小さな一歩', icon: '🌱', color: '#4caf50' },
  { id: 'travel', name: '旅行', icon: '✈️', color: '#2196f3' },
  { id: 'food', name: 'グルメ', icon: '🍜', color: '#ff7043' },
  { id: 'nature', name: '自然・アウトドア', icon: '🏔️', color: '#388e3c' },
  { id: 'sports', name: 'スポーツ・健康', icon: '🏃', color: '#e53935' },
  { id: 'culture', name: '趣味・カルチャー', icon: '🎨', color: '#8e24aa' },
  { id: 'learning', name: '学び・資格', icon: '📚', color: '#3949ab' },
  { id: 'work', name: '仕事・お金', icon: '💼', color: '#6d4c41' },
  { id: 'people', name: '人とのつながり', icon: '🤝', color: '#ec407a' },
  { id: 'life', name: '暮らし・自分', icon: '🏠', color: '#00897b' },
  { id: 'challenge', name: '挑戦・体験', icon: '🔥', color: '#f4511e' },
  { id: 'season', name: '季節・行事', icon: '🎍', color: '#c0ca33' },
]

export const rarityLabels: Record<Rarity, string> = {
  1: 'ブロンズ',
  2: 'シルバー',
  3: 'ゴールド',
  4: 'プラチナ',
}

export const achievements: Achievement[] = [
  ...small,
  ...travel,
  ...food,
  ...nature,
  ...sports,
  ...culture,
  ...learning,
  ...work,
  ...people,
  ...life,
  ...challenge,
  ...season,
]

const byId = new Map(achievements.map((a) => [a.id, a]))
const categoryById = new Map(categories.map((c) => [c.id, c]))

export function findAchievement(id: string): Achievement | undefined {
  return byId.get(id)
}

export function findCategory(id: string): Category | undefined {
  return categoryById.get(id)
}
