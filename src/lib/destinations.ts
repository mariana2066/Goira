import type { Interest, Lang } from '../types'

export type Place = { id: string; en: string; uk: string; tags: Interest[] }
export type Destination = {
  id: string
  en: string
  uk: string
  /** Lower-case word stems, so that "до Парижа" and "в Парижі" both match. */
  stems: string[]
  places: Place[]
}

const p = (id: string, en: string, uk: string, ...tags: Interest[]): Place => ({ id, en, uk, tags })

/** A short list of well-known places. Destinations without places get neutral prompts instead of made-up names. */
export const DESTINATIONS: Destination[] = [
  {
    id: 'barcelona', en: 'Barcelona', uk: 'Барселона', stems: ['barcelon', 'барселон'],
    places: [
      p('sagrada', 'Sagrada Família', 'Саграда Фамілія', 'art', 'history'),
      p('barceloneta', 'Barceloneta beach', 'Пляж Барселонета', 'sea'),
      p('guell', 'Park Güell', 'Парк Ґуель', 'art', 'nature'),
      p('boqueria', 'La Boqueria market', 'Ринок Бокерія', 'food', 'shopping'),
      p('gothic', 'Gothic Quarter', 'Готичний квартал', 'history', 'nightlife'),
      p('picasso', 'Picasso Museum', 'Музей Пікассо', 'art'),
      p('montjuic', 'Montjuïc hill', 'Пагорб Монжуїк', 'nature', 'active'),
      p('gracia', 'Gràcia neighbourhood', 'Район Ґрасія', 'food', 'nightlife'),
    ],
  },
  {
    id: 'paris', en: 'Paris', uk: 'Париж', stems: ['paris', 'париж'],
    places: [
      p('louvre', 'Louvre', 'Лувр', 'art', 'history'),
      p('montmartre', 'Montmartre', 'Монмартр', 'art', 'food'),
      p('eiffel', 'Eiffel Tower', 'Ейфелева вежа', 'history'),
      p('orsay', 'Musée d’Orsay', 'Музей Орсе', 'art'),
      p('marais', 'Le Marais', 'Квартал Маре', 'shopping', 'food', 'nightlife'),
      p('luxembourg', 'Luxembourg Gardens', 'Люксембурзький сад', 'nature'),
      p('versailles', 'Palace of Versailles', 'Версальський палац', 'history', 'nature'),
      p('canal', 'Canal Saint-Martin', 'Канал Сен-Мартен', 'nightlife', 'nature'),
    ],
  },
  {
    id: 'lisbon', en: 'Lisbon', uk: 'Лісабон', stems: ['lisbon', 'лісабон', 'лиссабон'],
    places: [
      p('alfama', 'Alfama', 'Алфама', 'history', 'nightlife'),
      p('belem', 'Belém Tower', 'Вежа Белен', 'history'),
      p('timeout', 'Time Out Market', 'Ринок Time Out', 'food'),
      p('cascais', 'Cascais beaches', 'Пляжі Кашкайша', 'sea'),
      p('sintra', 'Sintra', 'Сінтра', 'nature', 'history'),
      p('azulejo', 'National Tile Museum', 'Національний музей плитки', 'art'),
      p('bairro', 'Bairro Alto', 'Байру-Алту', 'nightlife', 'food'),
    ],
  },
  {
    id: 'rome', en: 'Rome', uk: 'Рим', stems: ['rome', 'рим', 'риму', 'римі'],
    places: [
      p('colosseum', 'Colosseum', 'Колізей', 'history'),
      p('vatican', 'Vatican Museums', 'Музеї Ватикану', 'art', 'history'),
      p('trastevere', 'Trastevere', 'Трастевере', 'food', 'nightlife'),
      p('trevi', 'Trevi Fountain', 'Фонтан Треві', 'history'),
      p('borghese', 'Villa Borghese gardens', 'Сади Вілли Боргезе', 'nature'),
      p('pantheon', 'Pantheon', 'Пантеон', 'history'),
      p('testaccio', 'Testaccio market', 'Ринок Тестаччо', 'food'),
    ],
  },
  {
    id: 'krakow', en: 'Kraków', uk: 'Краків', stems: ['krakow', 'kraków', 'cracow', 'краків', 'краков'],
    places: [
      p('wawel', 'Wawel Castle', 'Вавельський замок', 'history'),
      p('square', 'Main Market Square', 'Площа Ринок', 'history', 'food'),
      p('kazimierz', 'Kazimierz', 'Казімєж', 'nightlife', 'food', 'history'),
      p('wieliczka', 'Wieliczka Salt Mine', 'Соляна шахта у Величці', 'history', 'active'),
      p('mocak', 'MOCAK museum', 'Музей MOCAK', 'art'),
      p('kosciuszko', 'Kościuszko Mound', 'Курган Костюшка', 'nature', 'active'),
    ],
  },
  {
    id: 'carpathians', en: 'Carpathians', uk: 'Карпати', stems: ['carpathian', 'карпат'],
    places: [
      p('hoverla', 'Hoverla hike', 'Похід на Говерлу', 'active', 'nature'),
      p('synevyr', 'Lake Synevyr', 'Озеро Синевир', 'nature'),
      p('yaremche', 'Probiy waterfall in Yaremche', 'Водоспад Пробій у Яремчі', 'nature', 'shopping'),
      p('dzembronia', 'Dzembronia village', 'Село Дземброня', 'nature'),
      p('kolomyia', 'Pysanka Museum in Kolomyia', 'Музей писанки в Коломиї', 'art', 'history'),
      p('hutsul', 'Dinner with Hutsul dishes', 'Вечеря з гуцульськими стравами', 'food'),
    ],
  },
  {
    id: 'lviv', en: 'Lviv', uk: 'Львів', stems: ['lviv', 'львів', 'львов'],
    places: [
      p('rynok', 'Rynok Square', 'Площа Ринок', 'history'),
      p('opera', 'Lviv Opera', 'Львівська опера', 'art'),
      p('castle', 'High Castle hill', 'Високий Замок', 'nature', 'active'),
      p('lychakiv', 'Lychakiv Cemetery', 'Личаківський цвинтар', 'history'),
      p('sheptytsky', 'National Museum', 'Національний музей', 'art'),
      p('coffee', 'Coffee houses in the old town', 'Кав’ярні старого міста', 'food'),
    ],
  },
  ...(
    [
      ['prague', 'Prague', 'Прага', 'prague', 'прага', 'праги', 'празі', 'прагу'],
      ['vienna', 'Vienna', 'Відень', 'vienna', 'відень', 'відня', 'відні'],
      ['budapest', 'Budapest', 'Будапешт', 'budapest', 'будапешт'],
      ['berlin', 'Berlin', 'Берлін', 'berlin', 'берлін'],
      ['warsaw', 'Warsaw', 'Варшава', 'warsaw', 'варшав'],
      ['london', 'London', 'Лондон', 'london', 'лондон'],
      ['amsterdam', 'Amsterdam', 'Амстердам', 'amsterdam', 'амстердам'],
      ['madrid', 'Madrid', 'Мадрид', 'madrid', 'мадрид'],
      ['athens', 'Athens', 'Афіни', 'athens', 'афін', 'афіни', 'афіна'],
      ['istanbul', 'Istanbul', 'Стамбул', 'istanbul', 'стамбул'],
      ['milan', 'Milan', 'Мілан', 'milan', 'мілан'],
      ['venice', 'Venice', 'Венеція', 'venice', 'венеці'],
      ['kyiv', 'Kyiv', 'Київ', 'kyiv', 'київ', 'києва', 'києві', 'києво'],
      ['odesa', 'Odesa', 'Одеса', 'odesa', 'одеса', 'одеси', 'одесі', 'одесу', 'одесо'],
      ['tbilisi', 'Tbilisi', 'Тбілісі', 'tbilisi', 'тбілісі'],
      ['maldives', 'Maldives', 'Мальдіви', 'maldives', 'мальдів'],
      ['croatia', 'Croatia', 'Хорватія', 'croatia', 'хорваті'],
      ['greece', 'Greece', 'Греція', 'greece', 'греці'],
      ['italy', 'Italy', 'Італія', 'italy', 'італі'],
      ['spain', 'Spain', 'Іспанія', 'spain', 'іспані'],
      ['portugal', 'Portugal', 'Португалія', 'portugal', 'португалі'],
    ] as const
  ).map(([id, en, uk, ...stems]): Destination => ({ id, en, uk, stems, places: [] })),
]

/** Finds the first known destination in a text and where it starts and ends. */
export function findDestination(text: string): { destination: Destination; start: number; end: number } | null {
  const lower = text.toLowerCase()
  let best: { destination: Destination; start: number; end: number } | null = null
  for (const destination of DESTINATIONS) {
    for (const stem of destination.stems) {
      // Very short stems ("рим") must be a whole word, or they would match inside other words.
      const tail = stem.length <= 4 ? '(?![\\p{L}])' : '\\p{L}*'
      const match = new RegExp(`(?<!\\p{L})${stem}${tail}`, 'u').exec(lower)
      if (match && (!best || match.index < best.start)) {
        best = { destination, start: match.index, end: match.index + match[0].length }
      }
    }
  }
  return best
}

export function placeByKey(key: string): Place | undefined {
  const [, destinationId, placeId] = key.split(':')
  return DESTINATIONS.find((d) => d.id === destinationId)?.places.find((place) => place.id === placeId)
}

/** A known destination follows the interface language; anything else stays as the person typed it. */
export function destinationName(name: string, lang: Lang) {
  const typed = name.trim().toLowerCase()
  return DESTINATIONS.find((d) => d.en.toLowerCase() === typed || d.uk.toLowerCase() === typed)?.[lang] ?? name
}
