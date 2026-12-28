export type Lang = 'en' | 'uk'
export type Currency = 'UAH' | 'EUR' | 'USD'
export type BudgetScope = 'group' | 'person'

/** Either the person's own words, or a key of a built-in phrase that follows the interface language. */
export type Text = string | { key: string }

export type User = { id: string; name: string; email: string }

export type BudgetStyle = 'saver' | 'balanced' | 'comfort'
export type Pace = 'calm' | 'mixed' | 'active'
export type Interest = 'food' | 'art' | 'history' | 'nature' | 'sea' | 'active' | 'nightlife' | 'shopping'
export const INTERESTS: Interest[] = ['food', 'art', 'history', 'nature', 'sea', 'active', 'nightlife', 'shopping']

export type StyleProfile = {
  budget: BudgetStyle
  pace: Pace
  interests: Interest[]
  /** Places the person has been to. Private: never leaves their own profile. */
  visited: Text[]
}

export type TripParams = {
  destination: string
  /** ISO dates, yyyy-mm-dd; empty when not chosen yet. */
  start: string
  end: string
  budget: number | null
  currency: Currency
  budgetScope: BudgetScope
  people: number | null
  wishes: string
}

export type PlanItem = {
  id: string
  text: Text
  /** false: a suggestion; true: the person marked it as decided. */
  decided: boolean
}
export type Task = { id: string; text: Text; due: string; done: boolean }
export type BudgetCategory = 'stay' | 'tickets' | 'food' | 'fun'
export type Draft = {
  days: { id: string; items: PlanItem[] }[]
  /** Percent of the group budget. */
  split: Record<BudgetCategory, number>
  tasks: Task[]
}

export type MemberStatus = 'owner' | 'invited' | 'joined'
export type Member = {
  id: string
  name: string
  email: string
  status: MemberStatus
  style?: Omit<StyleProfile, 'visited'>
}

export type BookingKind = 'flight' | 'hotel'
export type BookingSource = 'email' | 'example'
export type Booking = {
  id: string
  kind: BookingKind
  title: string
  code: string
  start: string
  end: string
  source: BookingSource
  paid: boolean
  needsReview: boolean
}

export type Trip = TripParams & {
  id: string
  saved: boolean
  /** The invitation code from the server: the owner's own, or the one a guest came with. */
  invite?: string
  draft: Draft
  members: Member[]
  bookings: Booking[]
}

export type AppState = {
  lang: Lang | null
  user: User | null
  style: StyleProfile | null
  trips: Trip[]
  /** Ids of the guides with a heart. They stay in this browser. */
  saved: string[]
}
