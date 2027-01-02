import type { Lang, TripParams } from '../types'
import { todayIso } from './dates'
import { findDestination } from './destinations'
import { searchGuides, type Guide } from './guides'
import { parseTrip } from './parseTrip'

export type Answer =
  /** The words describe a trip, or ask something about a place we can plan a trip to. */
  | { kind: 'trip'; question: boolean; params: Partial<TripParams>; guide?: Guide }
  | { kind: 'guides'; guides: Guide[] }
  | { kind: 'none' }

const QUESTION = /\?|^\s*(?:як|що|де|коли|чому|чи|скільки|який|яка|яке|які|куди|how|what|where|when|why|which|who|is|are|can|do|does|should)(?!\p{L})/iu
const TOWARDS = /(?<!\p{L})(?:to|in|visit|до|в|у|на)\s+\p{Lu}/u

/**
 * What the chat can do before an AI service is connected: read a trip out of the words, or find a guide.
 * It never answers a question, and the interface says so. Nothing leaves the browser.
 */
export function answer(text: string, lang: Lang, today = todayIso()): Answer {
  const question = QUESTION.test(text)
  const { wishes, ...params } = parseTrip(text, lang, today)
  const known = findDestination(text)?.destination
  // An unknown place is only a guess from a capital letter: "Hello, help me" isn't a trip to Hello.
  if (params.destination && (known || params.start || params.people || params.budget || TOWARDS.test(text))) {
    // The words of a question aren't wishes for the trip.
    return { kind: 'trip', question, params: question || !wishes ? params : { ...params, wishes }, guide: known?.places.length ? known : undefined }
  }
  const words = text.trim().replace(/[?!.]+$/, '')
  const found = words.length > 2 ? searchGuides(words) : { guides: [], places: [] }
  const guides = [...new Set([...found.guides, ...found.places.map((x) => x.guide)])].slice(0, 3)
  return guides.length ? { kind: 'guides', guides } : { kind: 'none' }
}
