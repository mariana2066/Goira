import type { Named } from './destinations'
import { GUIDES, type Guide } from './guides'

/** A place without a guide of its own. The card opens the trip form with the place filled in. */
export type Escape = Named & { /** Whose photo from PHOTOS it is: each was taken in this very place. */ photo: string; region: Named }

/** The first row of "Trip ideas" on the home page. */
export const ESCAPES: Escape[] = [
  { photo: 'greece', en: 'Oia', uk: 'Ія', region: { en: 'Santorini, Greece', uk: 'Санторіні, Греція' } },
  { photo: 'croatia', en: 'Lastovo', uk: 'Ластово', region: { en: 'Dalmatia, Croatia', uk: 'Далмація, Хорватія' } },
  { photo: 'venice', en: 'Venice', uk: 'Венеція', region: { en: 'Veneto, Italy', uk: 'Венето, Італія' } },
  { photo: 'spain', en: 'Costa Brava', uk: 'Коста-Брава', region: { en: 'Catalonia, Spain', uk: 'Каталонія, Іспанія' } },
  { photo: 'portugal', en: 'Porto', uk: 'Порту', region: { en: 'Northern Portugal', uk: 'Північна Португалія' } },
  { photo: 'istanbul', en: 'Istanbul', uk: 'Стамбул', region: { en: 'Marmara, Türkiye', uk: 'Мармара, Туреччина' } },
]

/**
 * The second row: guides by Goira. A title names only what its guide has.
 * Trips of other people can stand here once people can share them. Don't make up travellers.
 */
export const STORIES: { guide: Guide; title: Named }[] = (
  [
    ['barcelona', 'Barcelona: Gaudí by day, Gràcia by night', 'Барселона: вдень Ґауді, увечері Ґрасія'],
    ['lisbon', 'Lisbon: old Alfama and the beaches of Cascais', 'Лісабон: стара Алфама й пляжі Кашкайша'],
    ['rome', 'Rome: the Colosseum, then lunch in Trastevere', 'Рим: Колізей, а потім обід у Трастевере'],
    ['krakow', 'Kraków: Wawel, Kazimierz and a salt mine', 'Краків: Вавель, Казімєж і соляна шахта'],
    ['lviv', 'Lviv: coffee houses and the High Castle', 'Львів: кав’ярні й Високий Замок'],
  ] as const
).flatMap(([id, en, uk]) => GUIDES.filter((x) => x.id === id).map((guide) => ({ guide, title: { en, uk } })))
