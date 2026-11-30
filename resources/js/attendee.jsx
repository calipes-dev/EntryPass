import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Seats } from './seats'
import QRCode from 'qrcode'
import { downloadTicket } from './ticket-image'
import { Icon } from './icons'
import { EventTime, Field, FormError, LoadState, Notice, Page, RegistrationSubmit, request, useData, useForm } from './shared'

function Availability({ event }) {
  if (Date.parse(event.ends_at) <= Date.now()) return <span className="availability full">Ended</span>
  const left = Math.max(0, event.capacity - event.registrations_count)
  return <span className={'availability ' + (left ? '' : 'full')}>{left ? left + ' of ' + event.capacity + ' spots left' : 'Full · 0/' + event.capacity + ' spots left'}</span>
}

export function EventList() {
  const { data, error } = useData('/events')
  return <>
    <header className="hero">
      <p className="hero-kicker">Free events in Cebu</p>
      <h1>Find your next event.</h1>
      <p>Reserve a spot and show your QR ticket at the door.</p>
    </header>
    <div className="d-flex align-items-baseline justify-content-between gap-3 mb-3">
      <h2 className="h4 m-0">Upcoming events</h2>
      <span className="small text-secondary">Cebu time (PHT)</span>
    </div>
    {!data ? <LoadState error={error} /> : data.length === 0 ? <p className="panel">No upcoming events yet.</p> :
      <div className="row g-3">
        {data.map(event => <div key={event.id} className="col-md-6">
          <article className="panel h-100 d-flex flex-column align-items-start">
            <Availability event={event} />
            <h3 className="h5 mt-3">{event.title}</h3>
            <p className="event-meta mb-1"><EventTime event={event} /></p>
            <p className="event-meta mb-4">{event.venue}</p>
            <Link className="btn btn-outline-primary icon-link mt-auto" to={'/events/' + event.id}>View event <Icon name="forward" /></Link>
          </article>
        </div>)}
      </div>}
  </>
}

export function EventDetails() {
  const { id } = useParams()
  const { data: event, error } = useData('/events/' + id)
  if (!event) return <LoadState error={error}/>
  const ended = Date.parse(event.ends_at) <= Date.now()
  const waitlist = event.registrations_count >= event.capacity || event.waitlisted_count > 0
  const url = '/events/' + id + '/register'
  return <Page title={event.title}>
    <Link className="icon-link" to="/"><Icon name="back"/>All events</Link>
    <div className="panel mt-3">
      <Availability event={event}/>
      <p className="mt-3">{event.description}</p>
      <p className="event-meta mb-1"><EventTime event={event}/></p>
      <p className="event-meta">{event.venue}</p>
      {ended || waitlist ? <button className="btn btn-primary" disabled>Register</button> :
        <Link className="btn btn-primary" to={url}>Register</Link>}
      {!ended && waitlist && <Link className="btn btn-outline-primary ms-2" to={url}>Join waitlist</Link>}
    </div>
  </Page>
}

export function RegistrationPage() {
  const { id } = useParams()
  const { data: event, error } = useData('/events/' + id)
  const navigate = useNavigate()
  const [seat, setSeat] = useState('')
  const [review, setReview] = useState(null)
  const [queue, setQueue] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const fields = useRef(null)
  const form = useForm('/events/' + id + '/register', ticket => navigate('/tickets', { replace: true, state: { ticket } }))
  useEffect(() => { window.scrollTo(0, 0) }, [review])
  function chooseSeat(value) {
    setSeat(value)
    requestAnimationFrame(() => fields.current?.focus())
  }
  if (!event) return <LoadState error={error}/>
  const waitlist = queue || event.registrations_count >= event.capacity || event.waitlisted_count > 0
  const seated = Number(event.capacity) === 30 && !waitlist
  return <Page title={event.title}>
    <Link to={'/events/' + id}>Back to event</Link>
    <RegistrationProgress step={review ? 2 : 1}/>
    {Date.parse(event.ends_at) <= Date.now() ? <Notice>Registration has closed.</Notice> : <>
      {seated && !review && <Seats event={event} selected={seat} select={chooseSeat}/>}
      <form noValidate className="panel mt-3" hidden={!!review || (seated && !seat)} onSubmit={e => {
        e.preventDefault()
        const element = e.currentTarget
        const data = Object.fromEntries(new FormData(element))
        const errors = {}
        if (!data.full_name.trim()) errors.full_name = ['Enter your full name.']
        if (!data.email.trim()) errors.email = ['Enter your email address.']
        else if (element.elements.email.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
          errors.email = ['This is not a valid email address. For example, use name@example.com.']
        }
        if (!data.mobile) errors.mobile = ['Enter your mobile number.']
        else if (!/^09[0-9]{9}$/.test(data.mobile)) errors.mobile = ['Enter an 11-digit mobile number starting with 09.']
        setFieldErrors(errors)
        const first = Object.keys(errors)[0]
        if (first) element.elements[first].focus()
        else setReview(data)
      }}>
        <h2 className="h4" ref={fields} tabIndex="-1">{waitlist ? 'Join the waitlist' : seated ? 'Reserve seat ' + seat : 'Attendee details'}</h2>
        {seated && <input type="hidden" name="seat" value={seat}/>}
        {waitlist && <input type="hidden" name="join_waitlist" value="1"/>}
        <Field required name="full_name" label="Full name" maxLength={150} autoComplete="name" errors={fieldErrors}/>
        <Field required name="email" label="Email address" type="email" autoComplete="email" errors={fieldErrors}/>
        <Field required name="mobile" label="Mobile number" type="tel" autoComplete="tel" placeholder="09171234567" pattern="09[0-9]{9}" errors={fieldErrors}/>
        <button className="btn btn-primary">Review details</button>
      </form>
      {review && <form className="panel mt-3 registration-review" onSubmit={form.submit}>
        <h2 className="h4">Confirmation Details</h2>
        <p><EventTime event={event}/><br/>{event.venue}</p>
        <dl>{[['Name',review.full_name],['Email',review.email],['Mobile',review.mobile],['Seat',review.seat],['Admission',waitlist ? 'Waitlist' : 'Free']].filter(([,value]) => value).map(([label,value]) =>
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        {Object.entries(review).map(([name,value]) => <input key={name} type="hidden" name={name} value={value}/>)}
        {form.error && <Notice>{Object.values(form.errors || {}).flat().join(' ') || form.error.message}</Notice>}
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline-secondary" disabled={form.busy} onClick={() => {
            if (form.errors?.waitlist) { setQueue(true); setSeat('') }
            if (form.errors?.seat) setSeat('')
            setFieldErrors(form.errors || {})
            setReview(null)
          }}>{form.errors?.waitlist ? 'Continue to waitlist' : 'Edit details'}</button>
          <RegistrationSubmit busy={form.busy}>{waitlist ? 'Confirm waitlist request' : 'Confirm reservation'}</RegistrationSubmit>
        </div>
      </form>}
    </>}
  </Page>
}

function RegistrationProgress({ step }) {
  return <div className="registration-progress">
    <ol aria-label="Registration steps">{['Registration Process','Confirmation Details','Ticket Details'].map((label, index) =>
      <li key={label} aria-current={index + 1 === step ? 'step' : undefined} data-complete={index + 1 <= step}>
        <strong>{index + 1}</strong><span>{label}</span>
      </li>)}</ol>
    <progress max="3" value={step} aria-label={'Registration step ' + step + ' of 3'}/>
  </div>
}
function Ticket({ ticket, registration }) {
  const [downloadError, setDownloadError] = useState(false)
  async function download() {
    setDownloadError(false)
    try {
      await downloadTicket(ticket)
    } catch {
      setDownloadError(true)
    }
  }
  const valid = ticket.status === 'confirmed' || ticket.status === 'checked_in'
  const [qr, setQr] = useState(null)
  const [qrError, setQrError] = useState(false)
  useEffect(() => {
    if (!valid) return
    let active = true
    QRCode.toDataURL(ticket.ticket_code, { width: 240, margin: 4, errorCorrectionLevel: 'M' }).then(
      url => { if (active) setQr(url) },
      () => { if (active) setQrError(true) },
    )
    return () => { active = false }
  }, [ticket.ticket_code, valid])

  return <Page title="Your ticket" narrow>
    {registration && <RegistrationProgress step={3}/>}
    <div className="panel ticket mt-3">
      <h2 className="h4">{ticket.event.title}</h2>
      <p className="event-meta mb-1"><EventTime event={ticket.event} /></p>
      <p className="event-meta">{ticket.event.venue}</p>
      {ticket.status === 'waitlisted' && <Notice color="warning">You are #{ticket.waitlist_position} on the waitlist.</Notice>}
      {ticket.status === 'cancelled' && <Notice color="secondary">Registration cancelled.</Notice>}
      {ticket.status === 'checked_in' && <Notice color="success">Checked in.</Notice>}
      {valid && <div className="qr-area">
        {qr ? <img src={qr} width="240" height="240" alt="QR code containing your ticket code" /> :
          <p className="m-3">{qrError ? 'Show the ticket code to staff.' : 'Generating QR code.'}</p>}
      </div>}
      <p className="fw-semibold mt-3 mb-1">{ticket.full_name}</p>
      {ticket.seat && <p>Seat <strong>{ticket.seat}</strong> · FREE<br/>{ticket.email} · {ticket.mobile}</p>}
      <code className="ticket-code">{ticket.ticket_code}</code>
    </div>
    {ticket.email_sent === false && <Notice color="warning">Your registration was saved, but we could not send an email to {ticket.email}. The address may be invalid or unreachable. {valid ? 'Please download your ticket below.' : 'Please save your waitlist code.'}</Notice>}
    {valid && qr && <button className="btn btn-primary mt-3" onClick={download}>Download ticket (PNG)</button>}
    {downloadError && <Notice>Could not download the ticket. Please try again.</Notice>}
    <p className="text-secondary mt-3">Keep a copy of this code. You can use it with your email to recover your ticket.</p>
    <Link to="/">Browse events</Link>
  </Page>
}

export function TicketLookup() {
  const [params] = useSearchParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const [ticket, setTicket] = useState(state?.ticket ?? null)
  useEffect(() => { if (state?.ticket) window.scrollTo(0, 0) }, [state])
  const cancelDialog = useRef(null)
  const [identity, setIdentity] = useState(() => state?.ticket ? {
    ticket_code: state.ticket.ticket_code, email: state.ticket.email,
  } : null)
  const [cancelError, setCancelError] = useState('')
  const [busy, setBusy] = useState(false)
  const form = useForm('/tickets/lookup', (result, element) => {
    setIdentity(Object.fromEntries(new FormData(element)))
    setTicket(result)
  })

  async function cancel() {
    if (busy) return
    setBusy(true)
    setCancelError('')
    try {
      setTicket(await request('/tickets/cancel', identity))
      if (state?.ticket) navigate('/tickets', { replace: true })
    } catch (error) {
      setCancelError(error.message)
    } finally {
      cancelDialog.current?.close()
      setBusy(false)
    }
  }

  if (ticket) return <>
    <Ticket ticket={ticket} registration={!!state?.ticket}/>
    <dialog ref={cancelDialog} className="seat-dialog" aria-labelledby="cancel-title" onCancel={e => { if (busy) e.preventDefault() }}>
      <h2 id="cancel-title" className="h4">Cancel your registration?</h2>
      <p>Your ticket for <strong>{ticket.event.title}</strong> will be cancelled.{ticket.seat && <> Seat {ticket.seat} will become available again.</>}</p>
      <div className="d-flex flex-wrap gap-2">
        <button autoFocus className="btn btn-outline-secondary" disabled={busy} onClick={() => cancelDialog.current.close()}>Keep registration</button>
        <button className="btn btn-danger" disabled={busy} onClick={cancel}>{busy ? "Cancelling…" : "Yes, cancel registration"}</button>
      </div>
    </dialog>
    <div className="narrow mt-3">
      {cancelError && <Notice>{cancelError}</Notice>}
      <div className="d-flex flex-column flex-sm-row flex-wrap gap-2">
        {['confirmed', 'waitlisted'].includes(ticket.status) && <button className="btn btn-outline-danger" onClick={() => cancelDialog.current.showModal()} disabled={busy}>Cancel registration</button>}
        <button className="btn btn-outline-secondary" onClick={() => { setTicket(null); setCancelError(''); if (state?.ticket) navigate('/tickets', { replace: true }) }} disabled={busy}>Find another ticket</button>
      </div>
    </div>
  </>
  return <Page title="Find your ticket" subtitle="Enter your ticket code and registration email." narrow>
    <form className="panel" noValidate onSubmit={form.submit}>
      <FormError form={form} />
      <Field name="ticket_code" label="Ticket code" defaultValue={params.get('code') || ''} autoCapitalize="characters" spellCheck={false} errors={form.errors} />
      <Field name="email" label="Email address" type="email" autoComplete="email" errors={form.errors} />
      <button className="btn btn-primary" disabled={form.busy}>Find ticket</button>
    </form>
  </Page>
}
