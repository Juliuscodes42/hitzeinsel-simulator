import { type FormEvent, useEffect, useState } from 'react'
import { type CityHit, EXAMPLE_CITIES, searchCities } from '../data/cities.ts'
import { calm, coarse } from './device.ts'

export type CitySelection = { kind: 'example'; id: string } | { kind: 'live'; hit: CityHit }

interface Props {
  selected: CitySelection | null
  onSelect: (selection: CitySelection) => void
  busy: boolean
}

/** Wechselnde Fragen im Suchfeld: Jede lädt dazu ein, an einen anderen Ort zu denken. */
const PROMPTS = [
  'Wo wohnst du?',
  'Wo willst du später leben?',
  'Wo wohnen deine Großeltern?',
  'Wo war dein schönster Sommer?',
  'Wo sollen deine Kinder aufwachsen?',
]

function useRotatingPrompt(): string {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (calm()) return
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % PROMPTS.length), 3000)
    return () => window.clearInterval(timer)
  }, [])
  return PROMPTS[index]
}

/** Frage 1: Ort wählen, über die Suche oder eine Beispielstadt. */
export function CityPicker({ selected, onSelect, busy }: Props) {
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<CityHit[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [searching, setSearching] = useState(false)
  const prompt = useRotatingPrompt()

  async function search(event: FormEvent) {
    event.preventDefault()
    if (query.trim().length < 2) return
    // Auf dem Handy die Tastatur schließen, sonst verdeckt sie die Treffer.
    if (coarse()) (document.activeElement as HTMLElement | null)?.blur()
    setSearching(true)
    setError(null)
    try {
      setHits(await searchCities(query.trim()))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Suche fehlgeschlagen.')
      setHits(null)
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="city-picker">
      <form className="search" onSubmit={search}>
        <label className="visually-hidden" htmlFor="city-search">
          Stadt oder Gemeinde in Deutschland suchen
        </label>
        <input
          id="city-search"
          type="search"
          autoComplete="off"
          placeholder={prompt}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" disabled={searching || busy}>
          {searching ? 'Suche …' : 'Suchen'}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
      {hits && hits.length === 0 && <p className="hint">Nichts gefunden. Probier den Namen der nächsten Stadt.</p>}
      {hits && hits.length > 0 && (
        <ul className="hits">
          {hits.map((hit) => (
            <li key={`${hit.lat},${hit.lon}`}>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  onSelect({ kind: 'live', hit })
                  setHits(null)
                  setQuery('')
                }}
              >
                <strong>{hit.name}</strong> <span>{hit.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="hint">Oder fang mit einer dieser Städte an:</p>
      <div className="chips" role="radiogroup" aria-label="Beispielstadt">
        {EXAMPLE_CITIES.map((city) => (
          <button
            key={city.id}
            type="button"
            role="radio"
            aria-checked={selected?.kind === 'example' && selected.id === city.id}
            className="chip"
            disabled={busy}
            onClick={() => onSelect({ kind: 'example', id: city.id })}
          >
            {city.name}
          </button>
        ))}
        {selected?.kind === 'live' && (
          <button type="button" role="radio" aria-checked className="chip">
            {selected.hit.name}
          </button>
        )}
      </div>
    </div>
  )
}
