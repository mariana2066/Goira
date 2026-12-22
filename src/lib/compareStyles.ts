import { INTERESTS, type Member } from '../types'

/** Compares everyone who answered the survey. Null until there are two people to compare. */
export function compareStyles(members: Member[]) {
  const styles = members.flatMap((m) => (m.style ? [m.style] : []))
  if (styles.length < 2) return null
  return {
    interests: INTERESTS.filter((interest) => styles.every((style) => style.interests.includes(interest))),
    sameBudget: styles.every((style) => style.budget === styles[0].budget),
    samePace: styles.every((style) => style.pace === styles[0].pace),
  }
}
