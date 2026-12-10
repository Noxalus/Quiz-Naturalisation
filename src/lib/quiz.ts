import { EXAM, officialQuestions, questions, themes, type Question } from './data'
import type { Progress } from './storage'

export type Mode = 'official' | 'random' | 'theme' | 'exam' | 'mistakes'
export type Item = { q: Question; choices: string[] }

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const toItems = (qs: Question[]): Item[] => qs.map((q) => ({ q, choices: shuffle(q.choices) }))

/** Priorise les questions jamais vues ou ratées, puis complète au hasard. */
function pickWeighted(pool: Question[], n: number, progress: Progress): Question[] {
  const weight = (q: Question) => {
    const s = progress.stats[q.id]
    if (!s) return 3
    if (!s.lastCorrect) return 4
    return 1
  }
  const keyed = pool.map((q) => ({ q, k: Math.random() ** (1 / weight(q)) }))
  keyed.sort((a, b) => b.k - a.k)
  return keyed.slice(0, n).map((x) => x.q)
}

export function mistakes(progress: Progress): Question[] {
  return questions.filter((q) => progress.stats[q.id] && !progress.stats[q.id].lastCorrect)
}

export function buildSession(mode: Mode, progress: Progress, opts: { theme?: string; count?: number } = {}): Item[] {
  if (mode === 'theme') {
    const pool = questions.filter((q) => q.theme === opts.theme)
    return toItems(pickWeighted(pool, opts.count ?? pool.length, progress))
  }
  if (mode === 'official') return toItems(pickWeighted(officialQuestions, opts.count ?? 20, progress))
  if (mode === 'mistakes') return toItems(shuffle(mistakes(progress)).slice(0, opts.count ?? 20))
  if (mode === 'exam') {
    // Questions de la liste officielle, réparties proportionnellement entre les thèmes.
    const picked: Question[] = []
    let remaining = EXAM.count
    themes.forEach((t, i) => {
      const pool = officialQuestions.filter((q) => q.theme === t.id)
      const n = i === themes.length - 1 ? remaining : Math.round((pool.length / officialQuestions.length) * EXAM.count)
      picked.push(...shuffle(pool).slice(0, n))
      remaining -= n
    })
    return toItems(shuffle(picked))
  }
  return toItems(pickWeighted(questions, opts.count ?? 20, progress))
}

export function mastery(pool: Question[], progress: Progress) {
  return { total: pool.length, mastered: pool.filter((q) => progress.stats[q.id]?.lastCorrect).length }
}

export function themeMastery(themeId: string, progress: Progress) {
  const pool = questions.filter((q) => q.theme === themeId)
  const mastered = pool.filter((q) => progress.stats[q.id]?.lastCorrect).length
  const seen = pool.filter((q) => progress.stats[q.id]).length
  return { total: pool.length, mastered, seen }
}
