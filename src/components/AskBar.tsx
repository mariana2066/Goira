import { ArrowUp, Sparkles, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { answer, type Answer } from '../lib/assistant'
import { formatRange } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { toParams, toValues, validate } from '../lib/tripValues'
import { go, href } from '../router'
import { newTrip } from '../services/draft'
import { useStore } from '../store'
import { Alert, Button, IconButton, LinkButton } from './ui'

/** The conversation lives until the tab is closed. It isn't saved or sent anywhere. */
let conversation: string[] = []

const EXAMPLES = ['trip.example1', 'trip.example3'] as const

function Reply({ text, reply }: { text: string; reply: Answer }) {
  const { t, lang, update } = useStore()
  const [status, setStatus] = useState<'idle' | 'busy' | 'failed'>('idle')

  if (reply.kind === 'none') return <p>{t('ask.none')}</p>
  if (reply.kind === 'guides') {
    return (
      <>
        <p>{t('ask.guides')}</p>
        <div className="ask-actions">
          {reply.guides.map((guide) => <LinkButton key={guide.id} href={href('guide', guide.id)}>{guide[lang]}</LinkButton>)}
        </div>
      </>
    )
  }

  const { params, guide, question } = reply
  const { start = '', end = '', people, budget, currency = 'UAH', wishes } = params
  const values = toValues(params)
  const facts = [
    params.destination, formatRange(start, end, lang), people && t('ask.people', { n: people }), budget && formatMoney(budget, currency, lang), wishes,
  ].filter(Boolean).join(' · ')

  async function plan() {
    if (status === 'busy') return
    setStatus('busy')
    try {
      const trip = await newTrip(toParams(values))
      update((s) => ({ ...s, trips: [trip, ...s.trips] }))
      go('draft', trip.id)
    } catch {
      setStatus('failed')
    }
  }

  return (
    <>
      <p>{t(question ? 'ask.question' : 'ask.trip')}</p>
      <p className="ask-facts">{facts}</p>
      <div className="ask-actions">
        {Object.keys(validate(values)).length === 0 && (
          <Button variant="secondary" aria-disabled={status === 'busy'} onClick={plan}>{t(status === 'busy' ? 'trip.busy' : 'trip.submit')}</Button>
        )}
        <LinkButton href={href('new', question ? params.destination : text)}>{t('ask.details')}</LinkButton>
        {guide && <LinkButton href={href('guide', guide.id)}>{t('ask.guide', { place: guide[lang] })}</LinkButton>}
      </div>
      <div role="alert">{status === 'failed' && <Alert tone="error">{t('trip.fail')}</Alert>}</div>
    </>
  )
}

/** The chat with the assistant: a line at the bottom of every page with the menu. The conversation opens above it. */
export function AskBar() {
  const { t, lang } = useStore()
  const [asked, setAsked] = useState(conversation)
  const [words, setWords] = useState('')
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const log = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [asked, open])

  function send(text: string) {
    setOpen(true)
    input.current?.focus()
    if (!text.trim()) return
    conversation = [...conversation, text.trim()]
    setAsked(conversation)
    setWords('')
  }

  const last = asked.length > 0 && open ? answer(asked[asked.length - 1], lang) : null
  return (
    <section
      className="ask"
      aria-label={t('nav.assistant')}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return
        setOpen(false)
        input.current?.focus()
      }}
    >
      <p className="sr-only" role="status">
        {last && t(last.kind === 'trip' ? (last.question ? 'ask.question' : 'ask.trip') : last.kind === 'guides' ? 'ask.guides' : 'ask.none')}
      </p>
      {open && (
        <div className="ask-panel">
          <div className="ask-head">
            <h2><Sparkles size={20} strokeWidth={1.5} aria-hidden />{t('nav.assistant')}</h2>
            <IconButton icon={X} label={t('ask.close')} onClick={() => { setOpen(false); input.current?.focus() }} />
          </div>
          <div className="ask-log" ref={log} tabIndex={0} role="group" aria-label={t('ask.log')}>
            <div className="ask-reply"><p>{t('ask.hello')}</p></div>
            {asked.length === 0 && (
              <div className="ask-actions">
                {EXAMPLES.map((key) => <Button key={key} onClick={() => send(t(key))}>{t(key)}</Button>)}
              </div>
            )}
            {asked.map((text, index) => (
              <div className="ask-turn" key={index}>
                <p className="ask-mine"><span className="sr-only">{t('ask.you')}: </span>{text}</p>
                <div className="ask-reply"><Reply text={text} reply={answer(text, lang)} /></div>
              </div>
            ))}
          </div>
        </div>
      )}
      <form
        className="ask-line"
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
          send(words)
        }}
      >
        <Sparkles size={20} strokeWidth={1.5} aria-hidden />
        <input
          ref={input}
          value={words}
          maxLength={300}
          autoComplete="off"
          enterKeyHint="send"
          aria-label={t('ask.label')}
          placeholder={t('ask.placeholder')}
          onClick={() => setOpen(true)}
          onChange={(event) => { setWords(event.target.value); setOpen(true) }}
        />
        <button type="submit" className="ask-send" aria-label={t('ask.send')} title={t('ask.send')}><ArrowUp size={20} strokeWidth={1.75} aria-hidden /></button>
      </form>
    </section>
  )
}
