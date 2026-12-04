import { photoSources, type Photo, type Theme } from '../data/themes.ts'

interface Props {
  theme: Theme
  /** Gegenbild zeigen (der gewählte Weg erwärmt die Erde über 2 °C). */
  damaged: boolean
  /** Gegenbild schon laden, damit es beim Umschalten sofort da ist. */
  loadDamaged: boolean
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
 */
export function Backdrop({ theme, damaged, loadDamaged }: Props) {
  return (
    <div className="backdrop" aria-hidden="true">
      <Layer photo={theme.photo} className="backdrop-photo" />
      {loadDamaged && (
        <Layer photo={theme.damaged} className={`backdrop-photo backdrop-damaged${damaged ? ' is-on' : ''}`} />
      )}
      <div className="backdrop-shade" />
    </div>
  )
}
