import bank from '../data/questions.json'

export type Theme = { id: string; title: string }
export type Question = {
  id: string
  theme: string
  official: boolean
  question: string
  answer: string
  choices: string[]
  explanation: string
  page: number
}

export const themes: Theme[] = bank.themes
export const questions: Question[] = bank.questions
export const officialQuestions = questions.filter((q) => q.official)
export const byId = new Map(questions.map((q) => [q.id, q]))

export const themeTitle = (id: string) => themes.find((t) => t.id === id)?.title ?? id

/** Format officiel de l'examen civique (service-public.gouv.fr). */
export const EXAM = { count: 40, minutes: 45, passMark: 32 }
