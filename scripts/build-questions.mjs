// Fusionne data/raw/*.json en src/data/questions.json et valide la banque.
// Convention des fichiers bruts : "c"[0] est toujours la bonne réponse
// (les choix sont mélangés à l'affichage).
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const rawDir = 'data/raw'
const files = readdirSync(rawDir).filter((f) => f.endsWith('.json')).sort()
const themes = []
const questions = []
const errors = []
const seen = new Set()

for (const file of files) {
  const data = JSON.parse(readFileSync(join(rawDir, file), 'utf8'))
  themes.push({ id: data.id, title: data.title })
  data.questions.forEach((q, i) => {
    const id = `${data.id}-${String(i + 1).padStart(3, '0')}`
    const where = `${file} #${i + 1}`
    if (!q.q || !q.e || !q.p) errors.push(`${where}: champ manquant`)
    if (!Array.isArray(q.c) || q.c.length !== 4) errors.push(`${where}: il faut 4 choix`)
    if (new Set(q.c).size !== q.c.length) errors.push(`${where}: choix en double`)
    if (seen.has(q.q)) errors.push(`${where}: question en double`)
    seen.add(q.q)
    questions.push({ id, theme: data.id, question: q.q, answer: q.c[0], choices: q.c, explanation: q.e, page: q.p })
  })
}

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
mkdirSync('src/data', { recursive: true })
writeFileSync('src/data/questions.json', JSON.stringify({ themes, questions }, null, 1))
console.log(`${questions.length} questions, ${themes.length} thèmes`)
for (const t of themes) console.log(`  ${t.title}: ${questions.filter((q) => q.theme === t.id).length}`)
