import { useEffect, useMemo, useState } from 'react'
import { EXAM, officialQuestions, questions, themeTitle, themes, type Question } from './lib/data'
import { buildSession, mastery, mistakes, themeMastery, type Item, type Mode } from './lib/quiz'
import { loadProgress, recordAnswers, recordExam, saveProgress, type Progress } from './lib/storage'

type Answer = { item: Item; chosen: string; correct: boolean }
type Session = { mode: Mode; title: string; items: Item[]; startedAt: number }
type Screen =
  | { name: 'home' }
  | { name: 'themes' }
  | { name: 'learn' }
  | { name: 'sheet'; theme: string }
  | { name: 'quiz'; session: Session }
  | { name: 'results'; session: Session; answers: Answer[]; timedOut: boolean }
  | { name: 'about' }

export default function App() {
  const [progress, setProgress] = useState<Progress>(loadProgress)
  const [screen, setScreen] = useState<Screen>({ name: 'home' })

  useEffect(() => {
    saveProgress(progress)
  }, [progress])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  const start = (mode: Mode, title: string, opts?: { theme?: string; count?: number }) => {
    const items = buildSession(mode, progress, opts)
    if (items.length === 0) return setScreen({ name: 'home' })
    setScreen({ name: 'quiz', session: { mode, title, items, startedAt: Date.now() } })
  }

  const finish = (session: Session, answers: Answer[], timedOut = false) => {
    let p = recordAnswers(progress, answers.map((a) => ({ id: a.item.q.id, correct: a.correct })))
    if (session.mode === 'exam') {
      p = recordExam(p, answers.filter((a) => a.correct).length, session.items.length)
    }
    setProgress(p)
    setScreen({ name: 'results', session, answers, timedOut })
  }

  const home = () => setScreen({ name: 'home' })

  return (
    <div className="app">
      {screen.name === 'home' && (
        <Home
          progress={progress}
          onOfficial={() => start('official', 'Questions officielles', { count: 20 })}
          onLearn={() => setScreen({ name: 'learn' })}
          onRandom={() => start('random', 'Quiz aléatoire', { count: 20 })}
          onThemes={() => setScreen({ name: 'themes' })}
          onExam={() => start('exam', 'Examen blanc')}
          onMistakes={() => start('mistakes', 'Revoir mes erreurs', { count: 20 })}
          onAbout={() => setScreen({ name: 'about' })}
        />
      )}
      {screen.name === 'themes' && (
        <Themes progress={progress} onBack={home} onPick={(id) => start('theme', themeTitle(id), { theme: id, count: 20 })} />
      )}
      {screen.name === 'learn' && <Learn onBack={home} onPick={(theme) => setScreen({ name: 'sheet', theme })} />}
      {screen.name === 'sheet' && (
        <Sheet
          theme={screen.theme}
          onBack={() => setScreen({ name: 'learn' })}
          onQuiz={() => start('theme', themeTitle(screen.theme), { theme: screen.theme, count: 20 })}
        />
      )}
      {screen.name === 'quiz' && (
        <Quiz key={screen.session.startedAt} session={screen.session} onQuit={home} onFinish={finish} />
      )}
      {screen.name === 'results' && (
        <Results
          session={screen.session}
          answers={screen.answers}
          timedOut={screen.timedOut}
          onHome={home}
          onRetry={() =>
            start(screen.session.mode, screen.session.title, {
              theme: screen.session.items[0]?.q.theme,
              count: screen.session.mode === 'exam' ? undefined : 20,
            })
          }
        />
      )}
      {screen.name === 'about' && <About progress={progress} onBack={home} onReset={() => setProgress({ stats: {}, exams: [] })} />}
    </div>
  )
}

function Home(props: {
  progress: Progress
  onOfficial: () => void
  onLearn: () => void
  onRandom: () => void
  onThemes: () => void
  onExam: () => void
  onMistakes: () => void
  onAbout: () => void
}) {
  const { progress } = props
  const mastered = questions.filter((q) => progress.stats[q.id]?.lastCorrect).length
  const pct = Math.round((mastered / questions.length) * 100)
  const errors = mistakes(progress).length
  const lastExam = progress.exams.at(-1)
  const off = mastery(officialQuestions, progress)

  return (
    <main className="screen">
      <header className="hero">
        <div className="flag" aria-hidden>
          <span /> <span /> <span />
        </div>
        <h1>Quiz Naturalisation</h1>
        <p className="muted">Préparez l'examen civique avec le Livret du citoyen 2026.</p>
      </header>

      <section className="card progress-card">
        <div className="progress-head">
          <strong>Ma progression</strong>
          <span>{mastered} / {questions.length} questions maîtrisées</span>
        </div>
        <div className="bar"><div style={{ width: `${pct}%` }} /></div>
        {lastExam && (
          <p className="muted small">
            Dernier examen blanc : {lastExam.score}/{lastExam.total} {lastExam.score >= EXAM.passMark ? '✅' : '❌'}
          </p>
        )}
      </section>

      <nav className="menu">
        <button className="menu-btn primary" onClick={props.onOfficial}>
          <span className="icon">⭐</span>
          <span>
            <strong>Questions officielles</strong>
            <small>Les questions de connaissance publiées pour l'examen · {off.mastered} / {off.total} maîtrisées</small>
          </span>
        </button>
        <button className="menu-btn" onClick={props.onLearn}>
          <span className="icon">📖</span>
          <span><strong>Fiches de révision</strong><small>Les questions avec leurs réponses, à lire avant de se tester</small></span>
        </button>
        <button className="menu-btn" onClick={props.onRandom}>
          <span className="icon">🎲</span>
          <span><strong>Quiz aléatoire</strong><small>20 questions sur tout le livret, plus approfondies</small></span>
        </button>
        <button className="menu-btn" onClick={props.onThemes}>
          <span className="icon">📚</span>
          <span><strong>Quiz par thème</strong><small>{themes.length} thèmes du livret</small></span>
        </button>
        <button className="menu-btn" onClick={props.onExam}>
          <span className="icon">⏱️</span>
          <span><strong>Examen blanc</strong><small>{EXAM.count} questions officielles, {EXAM.minutes} min, {EXAM.passMark} bonnes réponses pour réussir</small></span>
        </button>
        <button className="menu-btn" onClick={props.onMistakes} disabled={errors === 0}>
          <span className="icon">🔁</span>
          <span>
            <strong>Revoir mes erreurs</strong>
            <small>{errors === 0 ? 'Aucune erreur à revoir pour le moment' : `${errors} question${errors > 1 ? 's' : ''} à retravailler`}</small>
          </span>
        </button>
      </nav>

      <footer className="footer">
        <button className="link" onClick={props.onAbout}>À propos et partage</button>
      </footer>
    </main>
  )
}

function Themes({ progress, onBack, onPick }: { progress: Progress; onBack: () => void; onPick: (id: string) => void }) {
  return (
    <main className="screen">
      <TopBar title="Quiz par thème" onBack={onBack} />
      <div className="menu">
        {themes.map((t) => {
          const m = themeMastery(t.id, progress)
          const pct = Math.round((m.mastered / m.total) * 100)
          return (
            <button key={t.id} className="menu-btn theme" onClick={() => onPick(t.id)}>
              <span className="grow">
                <strong>{t.title}</strong>
                <small>{m.mastered} / {m.total} maîtrisées</small>
                <span className="bar thin"><span style={{ width: `${pct}%` }} /></span>
              </span>
            </button>
          )
        })}
      </div>
    </main>
  )
}

function Learn({ onBack, onPick }: { onBack: () => void; onPick: (id: string) => void }) {
  return (
    <main className="screen">
      <TopBar title="Fiches de révision" onBack={onBack} />
      <p className="muted small intro">Choisissez un thème pour lire les questions et leurs réponses, dans l'ordre du livret.</p>
      <div className="menu">
        {themes.map((t) => {
          const pool = questions.filter((q) => q.theme === t.id)
          return (
            <button key={t.id} className="menu-btn" onClick={() => onPick(t.id)}>
              <span className="grow">
                <strong>{t.title}</strong>
                <small>{pool.filter((q) => q.official).length} questions officielles · {pool.length} au total</small>
              </span>
            </button>
          )
        })}
      </div>
    </main>
  )
}

function Sheet({ theme, onBack, onQuiz }: { theme: string; onBack: () => void; onQuiz: () => void }) {
  const [officialOnly, setOfficialOnly] = useState(true)
  const [hidden, setHidden] = useState(false)
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set())
  const groups = useMemo(() => byPage(questions.filter((q) => q.theme === theme && (q.official || !officialOnly))), [theme, officialOnly])

  const toggleHidden = () => {
    setHidden(!hidden)
    setRevealed(new Set())
  }

  return (
    <main className="screen">
      <TopBar title={themeTitle(theme)} onBack={onBack} />
      <div className="sheet-tools">
        <div className="segmented" role="group" aria-label="Questions affichées">
          <button aria-pressed={officialOnly} onClick={() => setOfficialOnly(true)}>Officielles</button>
          <button aria-pressed={!officialOnly} onClick={() => setOfficialOnly(false)}>Toutes</button>
        </div>
        <label className="small">
          <input type="checkbox" checked={hidden} onChange={toggleHidden} /> Cacher les réponses
        </label>
      </div>
      {groups.map(([page, qs]) => (
        <section key={page} className="sheet-group">
          <h3 className="muted small">{source(page)}</h3>
          {qs.map((q) => (
            <article key={q.id} className="card">
              <strong>{nbsp(q.question)}</strong>
              {hidden && !revealed.has(q.id) ? (
                <button className="link reveal" onClick={() => setRevealed(new Set(revealed).add(q.id))}>Voir la réponse</button>
              ) : (
                <>
                  <p className="good-text"><strong>{nbsp(q.answer)}</strong></p>
                  <p className="small">{nbsp(q.explanation)}</p>
                </>
              )}
            </article>
          ))}
        </section>
      ))}
      <button className="btn primary" onClick={onQuiz}>Me tester sur ce thème</button>
    </main>
  )
}

function Quiz({ session, onQuit, onFinish }: { session: Session; onQuit: () => void; onFinish: (s: Session, a: Answer[], timedOut?: boolean) => void }) {
  const exam = session.mode === 'exam'
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [chosen, setChosen] = useState<string | null>(null)
  const item = session.items[index]
  const remaining = useCountdown(exam ? session.startedAt + EXAM.minutes * 60_000 : null)

  useEffect(() => {
    if (exam && remaining === 0) onFinish(session, answers, true)
  }, [exam, remaining, answers, onFinish, session])

  const choose = (c: string) => {
    if (chosen) return
    const answer = { item, chosen: c, correct: c === item.q.answer }
    const next = [...answers, answer]
    setAnswers(next)
    if (exam) {
      if (index + 1 >= session.items.length) onFinish(session, next)
      else setIndex(index + 1)
    } else {
      setChosen(c)
    }
  }

  const next = () => {
    if (index + 1 >= session.items.length) onFinish(session, answers)
    else {
      setIndex(index + 1)
      setChosen(null)
    }
  }

  const quit = () => {
    if (answers.length === 0 || window.confirm('Quitter ce quiz ? Les réponses déjà données seront enregistrées.')) {
      if (answers.length > 0 && !exam) onFinish(session, answers)
      else onQuit()
    }
  }

  return (
    <main className="screen quiz">
      <div className="quiz-top">
        <button className="link" onClick={quit} aria-label="Quitter">✕</button>
        <span className="muted">{session.title}</span>
        {exam && remaining !== null ? <span className={`timer ${remaining < 5 * 60_000 ? 'warn' : ''}`}>{fmt(remaining)}</span> : <span />}
      </div>
      <div className="bar thin"><div style={{ width: `${(index / session.items.length) * 100}%` }} /></div>
      <p className="muted small">
        Question {index + 1} / {session.items.length} · {themeTitle(item.q.theme)}
        {item.q.official && session.mode !== 'official' && <span className="badge">officielle</span>}
      </p>
      <h2 className="question">{item.q.question}</h2>
      <div className="choices">
        {item.choices.map((c) => {
          let cls = 'choice'
          if (chosen) {
            if (c === item.q.answer) cls += ' good'
            else if (c === chosen) cls += ' bad'
            else cls += ' dim'
          }
          return (
            <button key={c} className={cls} onClick={() => choose(c)} disabled={!!chosen}>
              {c}
            </button>
          )
        })}
      </div>
      {chosen && (
        <div className={`feedback ${chosen === item.q.answer ? 'ok' : 'ko'}`}>
          <strong>{chosen === item.q.answer ? 'Bonne réponse !' : 'Mauvaise réponse'}</strong>
          <p>{item.q.explanation}</p>
          <p className="muted small">{source(item.q.page)}</p>
          <button className="btn primary" onClick={next}>
            {index + 1 >= session.items.length ? 'Voir mon score' : 'Question suivante'}
          </button>
        </div>
      )}
    </main>
  )
}

function Results({ session, answers, timedOut, onHome, onRetry }: { session: Session; answers: Answer[]; timedOut: boolean; onHome: () => void; onRetry: () => void }) {
  const exam = session.mode === 'exam'
  const total = session.items.length
  const score = answers.filter((a) => a.correct).length
  const wrong = answers.filter((a) => !a.correct)
  const passed = score >= EXAM.passMark
  const pct = Math.round((score / Math.max(1, exam ? total : answers.length)) * 100)
  const [open, setOpen] = useState(exam)

  return (
    <main className="screen">
      <TopBar title="Résultat" onBack={onHome} />
      <section className="card score">
        <div className="big">{score} / {exam ? total : answers.length}</div>
        <div className="muted">{pct} % de bonnes réponses</div>
        {exam && (
          <p className={`verdict ${passed ? 'ok' : 'ko'}`}>
            {passed ? 'Examen réussi 🎉' : `Examen non réussi : il faut au moins ${EXAM.passMark} bonnes réponses.`}
          </p>
        )}
        {timedOut && <p className="muted small">Temps écoulé : les questions sans réponse comptent comme fausses.</p>}
      </section>

      {wrong.length > 0 && (
        <section>
          <button className="link" onClick={() => setOpen(!open)}>
            {open ? 'Masquer' : 'Voir'} mes {wrong.length} erreur{wrong.length > 1 ? 's' : ''}
          </button>
          {open && (
            <ul className="review">
              {wrong.map((a) => (
                <li key={a.item.q.id} className="card">
                  <strong>{a.item.q.question}</strong>
                  <p className="bad-text">Votre réponse : {a.chosen}</p>
                  <p className="good-text">Bonne réponse : {a.item.q.answer}</p>
                  <p className="small">{a.item.q.explanation}</p>
                  <p className="muted small">{source(a.item.q.page)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="actions">
        <button className="btn primary" onClick={onRetry}>Recommencer</button>
        <button className="btn" onClick={onHome}>Accueil</button>
      </div>
    </main>
  )
}

function About({ progress, onBack, onReset }: { progress: Progress; onBack: () => void; onReset: () => void }) {
  const [copied, setCopied] = useState(false)
  const url = useMemo(() => window.location.href.split('#')[0], [])
  const share = async () => {
    const data = { title: 'Quiz Naturalisation', text: "Entraîne-toi à l'examen civique de naturalisation :", url }
    if (navigator.share) {
      try { await navigator.share(data) } catch { /* partage annulé */ }
    } else {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    }
  }
  const answered = Object.keys(progress.stats).length

  return (
    <main className="screen">
      <TopBar title="À propos" onBack={onBack} />
      <section className="card">
        <h3>Partager l'appli</h3>
        <p className="small">Envoyez le lien à vos proches qui préparent aussi l'examen.</p>
        <button className="btn primary" onClick={share}>{copied ? 'Lien copié ✓' : 'Partager le lien'}</button>
      </section>
      <section className="card">
        <h3>Installer sur Android</h3>
        <ol className="small">
          <li>Ouvrez ce site dans Chrome.</li>
          <li>Touchez le menu ⋮ en haut à droite.</li>
          <li>Choisissez « Ajouter à l'écran d'accueil » ou « Installer l'application ».</li>
        </ol>
        <p className="small muted">L'appli fonctionne ensuite hors connexion.</p>
      </section>
      <section className="card">
        <h3>L'examen civique</h3>
        <p className="small">
          {EXAM.count} questions à choix multiples (connaissances et mises en situation), {EXAM.minutes} minutes au maximum.
          Il faut au moins {EXAM.passMark} bonnes réponses pour réussir.
        </p>
        <p className="small muted">
          Les {officialQuestions.length} « questions officielles » reprennent les intitulés de la liste des questions de connaissance
          publiée par le ministère de l'Intérieur (décembre 2025). Les réponses proposées ont été rédigées à partir du Livret du citoyen :
          elles ne sont pas forcément identiques à celles de l'examen. Les {questions.length - officialQuestions.length} autres questions
          approfondissent le livret. En cas de doute, le livret et service-public.gouv.fr font foi.
        </p>
      </section>
      <section className="card">
        <h3>Mes données</h3>
        <p className="small">Votre progression ({answered} questions déjà vues) est enregistrée uniquement sur cet appareil.</p>
        <button className="btn danger" onClick={() => window.confirm('Effacer toute la progression ?') && onReset()}>
          Réinitialiser ma progression
        </button>
      </section>
    </main>
  )
}

function TopBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="topbar">
      <button className="link" onClick={onBack} aria-label="Retour">←</button>
      <h2>{title}</h2>
    </div>
  )
}

function useCountdown(deadline: number | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (deadline === null) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [deadline])
  return deadline === null ? null : Math.max(0, deadline - now)
}

/** Regroupe les questions par page du livret ; celles hors livret (page 0) vont à la fin. */
function byPage(qs: Question[]): [number, Question[]][] {
  const groups = new Map<number, Question[]>()
  for (const q of qs) groups.set(q.page, [...(groups.get(q.page) ?? []), q])
  return [...groups].sort(([a], [b]) => (a || Infinity) - (b || Infinity))
}

/** Espaces insécables avant la ponctuation double, pour ne pas isoler un « ? » en début de ligne. */
const nbsp = (text: string) => text.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')

const source = (page: number) => (page > 0 ? `Livret du citoyen, page ${page}` : 'Information hors du livret du citoyen')

const fmt = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
