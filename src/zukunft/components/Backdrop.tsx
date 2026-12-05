import { photoSources, type Photo, type Theme } from '../data/themes.ts'

interface Props {
  theme: Theme
  /** Das Foto, das gerade zu sehen sein soll: das Motiv, sein Gegenbild oder ein Foto aus dem Geld-Teil. */
  shown: Photo
  /** Diese Fotos schon laden, damit sie beim Umschalten sofort da sind. */
  preload: readonly Photo[]
  /** Foto von eben, das nach einem Motivwechsel obenauf liegt und ausblendet. */
  fading?: Photo | null
}

function Layer({ photo, className }: { photo: Photo; className: string }) {
  const { tall, ...wide } = photoSources(photo)
  return (
    <picture>
      <source media={tall.media} srcSet={tall.srcSet} sizes={tall.sizes} />
      <img
        {...wide}
        alt=""
        className={className}
        style={{ objectPosition: photo.position }}
        decoding="async"
      />
    </picture>
  )
}

/**
 * Das Foto hinter der ganzen App, auf jeder Seite scharf. Es bleibt stehen, der Inhalt
 * scrollt darüber; nur hinter den Milchglas-Karten wird es weichgezeichnet.
 * Unten liegt immer das Motiv. Andere Fotos liegen darüber und werden weich ein- und
 * ausgeblendet. Ihre Reihenfolge bleibt fest, damit beim Wechsel nichts springt.
 */
export function Backdrop({ theme, shown, preload, fading }: Props) {
  const layers = new Map<string, Photo>()
  for (const p of [...preload, shown]) if (p.file !== theme.photo.file && !layers.has(p.file)) layers.set(p.file, p)
  return (
    <div className="backdrop" aria-hidden="true">
      <Layer photo={theme.photo} className="backdrop-photo" />
      {[...layers.values()].map((p) => (
        <Layer
          key={p.file}
          photo={p}
          className={`backdrop-photo backdrop-extra${p.file === shown.file ? ' is-on' : ''}`}
        />
      ))}
      {fading && <Layer key={`weg-${fading.file}`} photo={fading} className="backdrop-photo backdrop-fading" />}
      <div className="backdrop-shade" />
    </div>
  )
}
