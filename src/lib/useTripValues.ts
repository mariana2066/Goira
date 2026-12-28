import { useState } from 'react'
import type { Lang, Trip } from '../types'
import { parseTrip } from './parseTrip'
import { EMPTY, toValues, type Errors, type Name, type Values } from './tripValues'

/** The free text about a trip and the fields that fill in from it. */
export function useTripValues(lang: Lang, given = '', trip?: Trip) {
  const [prompt, setPrompt] = useState(given)
  const [values, setValues] = useState<Values>(() => (trip ? toValues(trip) : given ? toValues(parseTrip(given, lang)) : EMPTY))
  /** Fields the person typed in by hand. The free text never overwrites them. */
  const [touched, setTouched] = useState<Name[]>([])
  const [fromText, setFromText] = useState<Name[]>(() => (given ? (Object.keys(parseTrip(given, lang)) as Name[]) : []))
  const [errors, setErrors] = useState<Errors>({})

  function readPrompt(text: string) {
    setPrompt(text)
    const parsed = parseTrip(text, lang)
    const next = { ...toValues(parsed) }
    for (const name of touched) Object.assign(next, { [name]: values[name] })
    setValues(next)
    setFromText((Object.keys(parsed) as Name[]).filter((name) => !touched.includes(name)))
    setErrors({})
  }

  function set<N extends Name>(name: N, value: Values[N]) {
    setValues((all) => ({ ...all, [name]: value }))
    setTouched((all) => (all.includes(name) ? all : [...all, name]))
    setFromText((all) => all.filter((x) => x !== name))
    setErrors(({ [name]: _, ...rest }) => rest)
  }

  return { prompt, readPrompt, values, set, fromText, errors, setErrors }
}
