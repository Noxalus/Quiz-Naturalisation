// Progression enregistrée uniquement sur l'appareil (localStorage).
export type QStat = { seen: number; correct: number; lastCorrect: boolean }
export type ExamRecord = { date: string; score: number; total: number }
export type Progress = { stats: Record<string, QStat>; exams: ExamRecord[] }

const KEY = 'quiz-naturalisation:v1'

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Progress
  } catch {
    /* stockage illisible : on repart de zéro */
  }
  return { stats: {}, exams: [] }
}

export function saveProgress(p: Progress) {
  localStorage.setItem(KEY, JSON.stringify(p))
}

export function recordAnswers(p: Progress, answers: { id: string; correct: boolean }[]): Progress {
  const stats = { ...p.stats }
  for (const a of answers) {
    const s = stats[a.id] ?? { seen: 0, correct: 0, lastCorrect: false }
    stats[a.id] = { seen: s.seen + 1, correct: s.correct + (a.correct ? 1 : 0), lastCorrect: a.correct }
  }
  return { ...p, stats }
}

export function recordExam(p: Progress, score: number, total: number): Progress {
  const exams = [...p.exams, { date: new Date().toISOString(), score, total }].slice(-20)
  return { ...p, exams }
}
