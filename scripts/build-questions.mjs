// Fusionne la banque de questions et la valide.
// - data/fondamentales/*.json : une question par intitulé de la liste officielle
//   des questions de connaissance de l'examen civique (marquées "official").
// - data/raw/*.json : questions complémentaires tirées du livret, un fichier par thème.
// Convention : "c"[0] est toujours la bonne réponse (les choix sont mélangés à l'affichage).
// "p" est la page du Livret du citoyen 2026, ou 0 si l'information vient d'ailleurs.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const read = (dir) =>
  readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => ({ file: join(dir, f), data: JSON.parse(readFileSync(join(dir, f), 'utf8')) }))

const themes = []
const questions = []
const errors = []
const seen = new Set()

function add(q, id, theme, official, where) {
  if (!q.q || !q.e || typeof q.p !== 'number') errors.push(`${where}: champ manquant`)
  if (!Array.isArray(q.c) || q.c.length !== 4) errors.push(`${where}: il faut 4 choix`)
  if (new Set(q.c).size !== q.c.length) errors.push(`${where}: choix en double`)
  if (seen.has(q.q)) errors.push(`${where}: question en double`)
  seen.add(q.q)
  questions.push({ id, theme, official, question: q.q, answer: q.c[0], choices: q.c, explanation: q.e, page: q.p })
}

const raw = read('data/raw')
for (const { data } of raw) themes.push({ id: data.id, title: data.title })
const themeIds = new Set(themes.map((t) => t.id))

for (const { file, data } of read('data/fondamentales')) {
  if (!themeIds.has(data.theme)) errors.push(`${file}: thème inconnu ${data.theme}`)
  data.questions.forEach((q, i) => add(q, `off-${data.theme}-${String(i + 1).padStart(3, '0')}`, data.theme, true, `${file} #${i + 1}`))
}
for (const { file, data } of raw) {
  data.questions.forEach((q, i) => {
    if (seen.has(q.q)) return // déjà couverte par la liste officielle
    add(q, `${data.id}-${String(i + 1).padStart(3, '0')}`, data.id, false, `${file} #${i + 1}`)
  })
}

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
mkdirSync('src/data', { recursive: true })
writeFileSync('src/data/questions.json', JSON.stringify({ themes, questions }, null, 1))
const off = questions.filter((q) => q.official).length
console.log(`${questions.length} questions (${off} officielles), ${themes.length} thèmes`)
for (const t of themes) {
  const qs = questions.filter((q) => q.theme === t.id)
  console.log(`  ${t.title}: ${qs.length} (${qs.filter((q) => q.official).length} officielles)`)
}
