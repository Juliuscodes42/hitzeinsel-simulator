import { type FormEvent, useState } from 'react'
import { type CityHit, EXAMPLE_CITIES, searchCities } from '../data/cities.ts'

export type CitySelection = { kind: 'example'; id: string } | { kind: 'live'; hit: CityHit }

interface Props {
  selected: CitySelection
  onSelect: (selection: CitySelection) => void
  busy: boolean
}

/** Stadt wählen: Beispielstädte oder Suche. */
export function CityPicker({ selected, onSelect, busy }: Props) {
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<CityHit[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [searching, setSearching] = useState(false)

  async function search(event: FormEvent) {
    event.preventDefault()
    if (query.trim().length < 2) return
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
      <div className="chips" role="radiogroup" aria-label="Beispielstadt">
        {EXAMPLE_CITIES.map((city) => (
          <button
            key={city.id}
            type="button"
            role="radio"
            aria-checked={selected.kind === 'example' && selected.id === city.id}
            className="chip"
            disabled={busy}
            onClick={() => onSelect({ kind: 'example', id: city.id })}
          >
            {city.name}
          </button>
        ))}
        {selected.kind === 'live' && (
          <button type="button" role="radio" aria-checked className="chip">
            {selected.hit.name}
          </button>
        )}
      </div>
      <form className="search" onSubmit={search}>
        <label className="visually-hidden" htmlFor="city-search">
          Andere Stadt suchen
        </label>
        <input
          id="city-search"
          type="search"
          placeholder="Andere Stadt in Deutschland …"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" disabled={searching || busy}>
          {searching ? 'Suche …' : 'Suchen'}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
      {hits && hits.length === 0 && <p className="hint">Nichts gefunden.</p>}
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
    </div>
  )
}
