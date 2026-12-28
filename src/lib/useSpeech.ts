import { useEffect, useRef, useState } from 'react'
import type { Lang } from '../types'

type Results = ArrayLike<ArrayLike<{ transcript: string }>>
type Recognition = {
  lang: string
  continuous: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((event: { results: Results }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
}
type Browser = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }

/** Dictation by the browser itself. Not every browser has it: then `supported` is false and no microphone is shown. */
export function useSpeech(lang: Lang, onText: (spoken: string) => void) {
  const { SpeechRecognition, webkitSpeechRecognition } = window as unknown as Browser
  const Speech = SpeechRecognition ?? webkitSpeechRecognition
  const current = useRef<Recognition | null>(null)
  const listener = useRef(onText)
  const [listening, setListening] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => { listener.current = onText })
  useEffect(() => () => current.current?.abort(), [])

  function toggle() {
    if (current.current) return current.current.stop()
    if (!Speech) return
    const speech = new Speech()
    speech.lang = lang === 'uk' ? 'uk-UA' : 'en-GB'
    speech.continuous = true
    speech.onresult = ({ results }) => listener.current(Array.from(results, (result) => result[0].transcript.trim()).join(' '))
    // Silence and a stop by the person are not failures.
    speech.onerror = ({ error }) => setFailed(error !== 'no-speech' && error !== 'aborted')
    speech.onend = () => {
      current.current = null
      setListening(false)
    }
    setFailed(false)
    try {
      speech.start()
      current.current = speech
      setListening(true)
    } catch {
      setFailed(true)
    }
  }

  /** Drops what is still being recognised, so that it can't land on top of typed text. */
  const cancel = () => current.current?.abort()

  return { supported: Boolean(Speech), listening, failed, toggle, cancel }
}
