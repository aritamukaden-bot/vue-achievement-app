/**
 * 実績データを書きやすくするための道具
 *
 * 1件ずつ書くときは
 *   '富士山に登る'                 … レア度1（ブロンズ）
 *   ['富士山に登る', 3]            … レア度を指定
 *   ['富士山に登る', 3, 'ヒント']  … 説明つき
 * のどれかで書けます。
 */

/** 1: ブロンズ / 2: シルバー / 3: ゴールド / 4: プラチナ */
export type Rarity = 1 | 2 | 3 | 4

export type RawAchievement = string | [string, Rarity] | [string, Rarity, string]

export interface Achievement {
  /** URLや保存データで使う不変のID（カテゴリ＋名前から作る） */
  id: string
  name: string
  category: string
  rarity: Rarity
  description: string
}

/**
 * 名前から短いIDを作る（FNV-1aハッシュ）
 * 並び順を入れ替えたり途中に追加してもIDが変わらないので、
 * 保存済みの解除データが別の実績にずれることがありません。
 * ※ 名前を変えるとIDも変わる点に注意。
 */
export function makeId(category: string, name: string): string {
  let hash = 0x811c9dc5
  const text = `${category}:${name}`
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return `${category}-${(hash >>> 0).toString(36)}`
}

export function build(category: string, raws: RawAchievement[]): Achievement[] {
  return raws.map((raw) => {
    const [name, rarity = 1, description = ''] = typeof raw === 'string' ? [raw] : raw
    return { id: makeId(category, name), name, category, rarity, description }
  })
}

/**
 * 段階シリーズを作る
 * tiers('本を累計{n}冊読む', [10, 100], [1, 3])
 *   → ['本を累計10冊読む', 1], ['本を累計100冊読む', 3]
 */
export function tiers(template: string, counts: (number | string)[], rarities: Rarity[]): RawAchievement[] {
  return counts.map((n, i) => [
    template.replace('{n}', String(n)),
    rarities[i] ?? rarities[rarities.length - 1]!,
  ])
}

/** リストの全要素に同じ型の文を当てはめる */
export function each(items: string[], template: string, rarity: Rarity = 1): RawAchievement[] {
  return items.map((item) => [template.replace('{x}', item), rarity])
}

export const PREFECTURES = [
  '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県',
  '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県',
  '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県',
  '岐阜県', '静岡県', '愛知県', '三重県',
  '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県',
  '鳥取県', '島根県', '岡山県', '広島県', '山口県',
  '徳島県', '香川県', '愛媛県', '高知県',
  '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県',
]
