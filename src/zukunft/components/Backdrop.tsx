import { photoSources, type Photo, type Theme } from '../data/themes.ts'

interface Props {
  theme: Theme
  /** Gegenbild zeigen (der gewählte Weg erwärmt die Erde über 2 °C). */
  damaged: boolean
  /** Gegenbild schon laden, damit es beim Umschalten sofort da ist. */
  loadDamaged: boolean
  /** Scharf auf Start und Ergebnis, unscharf hinter den Fragen. */
  mode: 'sharp' | 'blur'
}

function Layer({ photo, className }: { photo: Photo; className: string }) {
  return (
    <img
      {...photoSources(photo)}
      sizes="100vw"
      alt=""
      className={className}
      style={{ objectPosition: photo.position }}
      decoding="async"
    />
  )
}

/** Das Foto hinter der ganzen App. Es bleibt stehen, der Inhalt scrollt darüber. */
export function Backdrop({ theme, damaged, loadDamaged, mode }: Props) {
  return (
    <div className="backdrop" data-mode={mode} aria-hidden="true">
      <Layer photo={theme.photo} className="backdrop-photo" />
      {loadDamaged && (
        <Layer photo={theme.damaged} className={`backdrop-photo backdrop-damaged${damaged ? ' is-on' : ''}`} />
      )}
      <div className="backdrop-shade" />
    </div>
  )
}
