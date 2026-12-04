/**
 * Die Motive der Startseite. Bei jedem Besuch wird eins gezogen und bleibt,
 * bis der Tab geschlossen wird. Jedes Motiv hat ein Gegenbild: dieselbe Art
 * Landschaft, beschädigt. Es erscheint, wenn der gewählte Weg die Erde um
 * mehr als 2 °C erwärmt.
 */

export interface Photo {
  /** Dateiname ohne Größe, z. B. „wald“ für wald-1920.jpg und wald-hoch-1000.jpg. */
  file: string
  /** Was und wo, für die Bildunterschrift. */
  place: string
  /** Bildausschnitt auf schmalen Bildschirmen (CSS object-position). */
  position: string
  /** Seitenverhältnis des Fotos (Breite durch Höhe). */
  ratio: number
  /** Vorhandene Breiten in Pixeln: das ganze Foto quer … */
  wide: readonly number[]
  /** … und ein Ausschnitt im Hochformat fürs Handy (Seitenverhältnis TALL_RATIO, um `position` herum). */
  tall: readonly number[]
  title: string
  author: string
  license: string
  url: string
}

export interface Theme {
  id: string
  name: string
  headline: string
  sub: string
  /** Farbe für Knöpfe und Markierungen, passend zum Foto. */
  accent: string
  photo: Photo
  damaged: Photo
}

export const THEMES: readonly Theme[] = [
  {
    id: 'wald',
    name: 'Wald',
    headline: 'Dieser Wald ist älter als du.',
    sub: 'Wie sieht er aus, wenn du alt bist?',
    accent: '#2f7a3e',
    photo: {
      file: 'wald',
      place: 'Farnwald im Frühsommer, Schweden',
      position: '50% 50%',
      ratio: 1.5,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1586],
      title: 'Beech and ferns in Gullmarsskogen',
      author: 'W.carter',
      license: 'CC0',
      url: 'https://commons.wikimedia.org/wiki/File:Beech_and_ferns_in_Gullmarsskogen.jpg',
    },
    damaged: {
      file: 'wald-c',
      place: 'Harz, Wurmberg: Fichten nach Dürre und Borkenkäfer',
      position: '50% 50%',
      ratio: 1.461,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1600],
      title: 'Braunlage – Wurmberg 01',
      author: 'Llez',
      license: 'CC BY-SA 3.0',
      url: 'https://commons.wikimedia.org/wiki/File:Braunlage_-_Wurmberg_01.jpg',
    },
  },
  {
    id: 'sommer',
    name: 'Sommer',
    headline: 'Wie heiß wird dein Sommer 2050?',
    sub: 'Mohn, Kamille, Gerste. Und wie viele Tage über 30 Grad?',
    accent: '#c7351f',
    photo: {
      file: 'sommer',
      place: 'Mohn und Kamille am Gerstenfeld',
      position: '40% 50%',
      ratio: 1.529,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1556],
      title: 'Camomille sauvage, coquelicots au bord d’un champ d’orge',
      author: 'JackyM59',
      license: 'CC BY-SA 4.0',
      url: 'https://commons.wikimedia.org/wiki/File:Camomille_sauvage_(Matricaria_chamomilla),_coquelicots_(Papaver_rhoeas)_au_bord_d%27un_champ_d%27orge_(Hordeum_vulgare).jpg',
    },
    damaged: {
      file: 'sommer-c',
      place: 'Dürrbrunn, Franken, Juli 2022: verdorrte Wiesen',
      position: '52% 50%',
      ratio: 1.335,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1600],
      title: 'Dürrbrunn Feld 2022',
      author: 'Ermell',
      license: 'CC BY-SA 4.0',
      url: 'https://commons.wikimedia.org/wiki/File:D%C3%BCrrbrunn_Feld-20220717-RM-164102.jpg',
    },
  },
  {
    id: 'winter',
    name: 'Winter',
    headline: 'Wann hast du zuletzt einen Schneemann gebaut?',
    sub: 'Und wann baut ihn deine Stadt zum letzten Mal?',
    accent: '#2f68a8',
    photo: {
      file: 'winter',
      place: 'Rhön, Melpertser Rasenberg',
      position: '30% 50%',
      ratio: 1.903,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1600],
      title: 'Winter auf dem Melpertser Rasenberg',
      author: 'Jörg Braukmann',
      license: 'CC BY-SA 4.0',
      url: 'https://commons.wikimedia.org/wiki/File:Winter_auf_dem_Melpertser_Rasenberg.jpg',
    },
    damaged: {
      file: 'winter-c',
      place: 'Münsterland: Winter mit Nebel statt Schnee',
      position: '52% 50%',
      ratio: 1.778,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1600],
      title: 'Dülmen, Dernekamp, Bäume im Nebel',
      author: 'Dietmar Rabich',
      license: 'CC BY-SA 4.0',
      url: 'https://commons.wikimedia.org/wiki/File:D%C3%BClmen,_Kirchspiel,_Dernekamp,_B%C3%A4ume_im_Nebel_--_2023_--_9268.jpg',
    },
  },
  {
    id: 'gletscher',
    name: 'Gletscher',
    headline: 'Gletscher wachsen in Jahrhunderten.',
    sub: 'Sie schmelzen in Jahrzehnten. Was schmilzt noch?',
    accent: '#2f78b0',
    photo: {
      file: 'gletscher',
      place: 'Großer Aletschgletscher, Schweiz',
      position: '62% 50%',
      ratio: 1.585,
      wide: [1280, 1920, 2000],
      tall: [782],
      title: 'Aletschgletscher vom Eggishorn',
      author: 'Tobias Alt',
      license: 'CC BY-SA 4.0',
      url: 'https://commons.wikimedia.org/wiki/File:Aletschgletscher-Eggishorn.jpg',
    },
    damaged: {
      file: 'gletscher-c',
      place: 'Rhonegletscher 2014: Wo das Eis einst ins Tal reichte, liegt Fels',
      position: '45% 50%',
      ratio: 1.5,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1586],
      title: 'Rhonegletscher, Obergoms 2014',
      author: 'Roy Egloff',
      license: 'CC BY-SA 4.0',
      url: 'https://commons.wikimedia.org/wiki/File:CH.VS.Obergoms_2014-06-30_Rhone-Glacier_6093_3x2-R_5K.jpg',
    },
  },
  {
    id: 'antarktis',
    name: 'Antarktis',
    headline: 'Weit weg. Und trotzdem dein Meer.',
    sub: 'Was hier schmilzt, hebt das Wasser auch an der Nordsee.',
    accent: '#23809a',
    photo: {
      file: 'antarktis',
      place: 'Eisberg vor der Antarktischen Halbinsel',
      position: '58% 50%',
      ratio: 1.5,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1586],
      title: 'Once an iceberg, now a growler and a sculpture',
      author: 'Virtual-Pano',
      license: 'CC BY-SA 4.0',
      url: 'https://commons.wikimedia.org/wiki/File:114_once_an_iceberg_now_a_Growler_and_a_scupture_V-P.jpg',
    },
    damaged: {
      file: 'antarktis-c',
      place: 'Spitzbergen: Ein Gletscher zieht sich zurück und gibt eine Insel frei',
      position: '70% 50%',
      ratio: 1.778,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1600],
      title: 'A new island released by the Svitjordbreen, Svalbard',
      author: 'AWeith',
      license: 'CC BY-SA 4.0',
      url: 'https://commons.wikimedia.org/wiki/File:A_new_island_released_by_the_Svitjordbreen,_Svalbard.jpg',
    },
  },
  {
    id: 'kueste',
    name: 'Küste',
    headline: 'Die Küste, an der du Sandburgen gebaut hast.',
    sub: 'Wie hoch steht das Wasser, wenn deine Kinder dort spielen?',
    accent: '#1d737c',
    photo: {
      file: 'kueste',
      place: 'Nordfriesisches Wattenmeer mit Hallig',
      position: '42% 50%',
      ratio: 1.506,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1580],
      title: 'Nordfriesisches Wattenmeer',
      author: 'Ralf Roletschek',
      license: 'CC BY-SA 3.0',
      url: 'https://commons.wikimedia.org/wiki/File:13-09-29-nordfriesisches-wattenmeer-RalfR-15.jpg',
    },
    damaged: {
      file: 'kueste-c',
      place: 'Sturmflut an der Hörnum Odde, Sylt',
      position: '38% 50%',
      ratio: 1.553,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1532],
      title: 'Sturmflut im NSG Hörnum Odde, Sylt',
      author: 'Nishkam42',
      license: 'CC BY-SA 4.0',
      url: 'https://commons.wikimedia.org/wiki/File:Sturmflut_im_NSG_H%C3%B6rnum_Odd--Sylt.jpg',
    },
  },
  {
    id: 'eisbaer',
    name: 'Eisbär',
    headline: 'Eisbären jagen vom Eis aus.',
    sub: 'Es schmilzt jedes Jahr früher. Was ändert sich bei dir?',
    accent: '#2d6f9c',
    photo: {
      file: 'eisbaer',
      place: 'Eisbär an der Eiskante, Arktis',
      position: '25% 50%',
      ratio: 1.5,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1587],
      title: 'Polar Bears Across the Arctic Face Shorter Sea Ice Season',
      author: 'NASA Goddard Space Flight Center',
      license: 'Public Domain',
      url: 'https://commons.wikimedia.org/wiki/File:Polar_Bears_Across_the_Arctic_Face_Shorter_Sea_Ice_Season_(29664357826)_(2).jpg',
    },
    damaged: {
      file: 'eisbaer-c',
      place: 'Spitzbergen: Das Meereis ist weg, der Eisbär sitzt den Sommer über an Land fest',
      position: '29% 50%',
      ratio: 1.778,
      wide: [1280, 1920, 2880, 3570],
      tall: [1000, 1245],
      title: 'Polar bear (Ursus maritimus) in Krossfjord, Svalbard',
      author: 'AWeith',
      license: 'CC BY-SA 4.0',
      url: 'https://commons.wikimedia.org/wiki/File:Polar_bear_(Ursus_maritimus)_in_Krossfjord,_Svalbard.jpg',
    },
  },
  {
    id: 'groenland',
    name: 'Grönland',
    headline: 'Grönland verliert jedes Jahr Milliarden Tonnen Eis.',
    sub: 'Und wie warm wird es da, wo du alt wirst?',
    accent: '#1c7d8c',
    photo: {
      file: 'groenland',
      place: 'Jakobshavn-Gletscher an der Diskobucht, Grönland',
      position: '58% 50%',
      ratio: 1.5,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1587],
      title: 'Aerial view of Jakobshavn Glacier at Disko Bay (Greenland)',
      author: 'Giles Laurent',
      license: 'CC BY-SA 4.0',
      url: 'https://commons.wikimedia.org/wiki/File:024_Aerial_view_of_Jakobshavn_Glacier_at_Disko_Bay_(Greenland)_Photo_by_Giles_Laurent.jpg',
    },
    damaged: {
      file: 'groenland-c',
      place: 'Athabasca-Gletscher, Kanada: Er wird jedes Jahr kürzer',
      position: '43% 50%',
      ratio: 2.197,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1084],
      title: 'Athabasca Glacier from the valley floor, Jasper National Park',
      author: 'Ethan Sahagun',
      license: 'CC BY 4.0',
      url: 'https://commons.wikimedia.org/wiki/File:Athabasca_Glacier_from_the_valley_floor,_Jasper_National_Park,_Alberta,_Canada.jpg',
    },
  },
  {
    id: 'moor',
    name: 'Moor',
    headline: 'Diese Eiche hat schon viele Sommer gesehen.',
    sub: 'Wie viele heiße kommen noch dazu?',
    accent: '#55702a',
    photo: {
      file: 'moor',
      place: 'Eiche im Venner Moor bei Senden, Münsterland',
      position: '38% 50%',
      ratio: 1.5,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1587],
      title: 'Senden, Venner Moor -- 2013 -- 2299',
      author: 'Dietmar Rabich',
      license: 'CC BY-SA 4.0',
      url: 'https://commons.wikimedia.org/wiki/File:Senden,_Venner_Moor_--_2013_--_2299.jpg',
    },
    damaged: {
      file: 'moor-c',
      place: 'Lusen, Bayerischer Wald: Fichten, vom Borkenkäfer abgetötet',
      position: '50% 50%',
      ratio: 1.495,
      wide: [1280, 1920, 2880, 3840],
      tall: [1000, 1592],
      title: 'Dead trees at Lusen mountain in Bavaria',
      author: 'High Contrast',
      license: 'CC BY 3.0 DE',
      url: 'https://commons.wikimedia.org/wiki/File:Dead_trees_at_Lusen_mountain_in_Bavaria.jpg',
    },
  },
]

/**
 * Bilder für „Kann sich die Welt das leisten?“: Was Kohle, Öl und Gas anrichten.
 * Sie erscheinen bei den Schritten über fossiles Geld und Schäden, unabhängig vom Motiv.
 */
export const MONEY_PHOTOS = {
  kohle: {
    file: 'geld-kohle',
    place: 'Schaufelradbagger im Braunkohle-Tagebau Garzweiler, 2019',
    position: '53% 50%',
    ratio: 1.779,
    wide: [1280, 1920, 2880, 3840],
    tall: [1000, 1338],
    title: 'Garzweiler surface mine Bucket-wheel excavator 2019 1',
    author: 'Arne Müseler',
    license: 'CC BY-SA 3.0 DE',
    url: 'https://commons.wikimedia.org/wiki/File:Garzweiler_surface_mine_Bucket-wheel_excavator_2019_1.jpg',
  },
  raffinerie: {
    file: 'geld-raffinerie',
    place: 'Ölraffinerie Collombey und Kraftwerk Chavalon, Schweiz',
    position: '80% 50%',
    ratio: 1.778,
    wide: [1280, 1920, 2880, 3840],
    tall: [1000, 1339],
    title: 'Raffinerie de Collombey et centrale thermique de Chavalon',
    author: 'Christian David',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Raffinerie_de_Collombey_et_centrale_thermique_de_Chavalon.jpg',
  },
  duerre: {
    file: 'geld-duerre',
    place: 'Ausgetrockneter Boden bei Dürre',
    position: '50% 50%',
    ratio: 1.5,
    wide: [1280, 1920, 2880, 3840],
    tall: [1000, 1587],
    title: 'Klimawandel 003 2016 06 06',
    author: 'Friedrich Haag',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Klimawandel_003_2016_06_06.jpg',
  },
} as const satisfies Record<string, Photo>

/** Ab dieser Erwärmung im Jahr 2100 zeigt die App das Gegenbild: Das Pariser Ziel von „deutlich unter 2 °C“ ist verfehlt. */
export const DAMAGED_ABOVE = 2

const STORAGE_KEY = 'wozu-zukunft-motiv'

type Store = Pick<Storage, 'getItem' | 'setItem'>

function sessionStore(): Store | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

/**
 * Motiv für diesen Besuch: das gespeicherte, sonst ein zufälliges.
 * Ohne Speicher (privates Fenster, blockiert) wird einfach gezogen.
 */
export function pickTheme(store: Store | null = sessionStore(), random: () => number = Math.random): Theme {
  try {
    const saved = store?.getItem(STORAGE_KEY)
    const found = THEMES.find((t) => t.id === saved)
    if (found) return found
  } catch {
    // Speicher nicht lesbar: neu ziehen.
  }
  const theme = THEMES[Math.min(THEMES.length - 1, Math.floor(random() * THEMES.length))]
  try {
    store?.setItem(STORAGE_KEY, theme.id)
  } catch {
    // Nicht schlimm: Dann gibt es beim Neuladen eben ein anderes Motiv.
  }
  return theme
}

/** Breite durch Höhe der Hochformat-Ausschnitte (bilder/*-hoch-*.jpg). */
export const TALL_RATIO = 0.62

/**
 * Bildquellen, damit das Foto auf jedem Bildschirm scharf ist.
 *
 * Das Foto füllt immer den ganzen Bildschirm (object-fit: cover). Ist der Bildschirm
 * schmaler als das Foto, wird es auf die Bildschirmhöhe gestreckt und ist dann breiter
 * als der Bildschirm. Deshalb rechnet `sizes` in diesem Fall mit der Höhe.
 * Im Hochformat (Handy) gibt es einen eigenen Ausschnitt: So lädt das Handy nicht das
 * ganze breite Foto, von dem es nur ein Drittel zeigt, und bekommt trotzdem volle Schärfe.
 */
export function photoSources(photo: Photo) {
  const wide = photo.wide.map((w) => `./bilder/${photo.file}-${w}.jpg ${w}w`).join(', ')
  const tall = photo.tall.map((w) => `./bilder/${photo.file}-hoch-${w}.jpg ${w}w`).join(', ')
  const cover = (ratio: number) => `(max-aspect-ratio: ${Math.round(ratio * 1000)}/1000) calc(100vh * ${ratio}), 100vw`
  return {
    src: `./bilder/${photo.file}-${photo.wide[Math.min(1, photo.wide.length - 1)]}.jpg`,
    srcSet: wide,
    sizes: cover(photo.ratio),
    tall: { srcSet: tall, sizes: cover(TALL_RATIO), media: '(orientation: portrait)' },
  }
}
