import occupiedSeat from '../images/occupied-seat.png?inline'
import { useEffect, useRef, useState } from 'react'
import { Notice, request } from './shared'

const rows = [
  [150, [355,440,525,610,696,972,1060,1146,1231,1318]],
  [386, [344,432,521,608,697,973,1061,1149,1238,1326]],
  [633, [345,433,521,609,698,973,1061,1150,1239,1327]],
]
const chairs = rows.flatMap(([y, centers], row) => centers.map((x, i) => ({
  x, y, id: 'ABCDEF'[row * 2 + Math.floor(i / 5)] + (i % 5 + 1),
})))

export function Seats({ event, selected, select }) {
  const [occupied, setOccupied] = useState(event.occupied_seats)

  const [zoom, setZoom] = useState(1)
  const [offline, setOffline] = useState(false)
  const viewport = useRef(null)

  useEffect(() => {
    let active = true, timer
    async function update() {
      if (document.hidden) {
        timer = setTimeout(update, 3000)
        return
      }


      try {
        const fresh = await request('/events/' + event.id)
        if (active) { setOccupied(fresh.occupied_seats); setOffline(false) }
      } catch { if (active) setOffline(true) }
      if (active) timer = setTimeout(update, 3000)
    }
    timer = setTimeout(update, 3000)
    return () => { active = false; clearTimeout(timer) }
  }, [event.id])
  const ended = Date.parse(event.ends_at) <= Date.now()
  return <section className="panel mt-3">
    <h2 className="h4">Choose your seat</h2>
    <p>30 seats · {30 - occupied.length} available · {occupied.length} occupied · Selected {selected || '—'} · Admission <strong>FREE</strong></p>
    <progress className="seat-progress" value={occupied.length} max="30" aria-label="Occupied seats"/>
    {occupied.length === 30 && <Notice color="warning">Full</Notice>}
    {offline && <Notice color="warning">Reconnecting to seat availability…</Notice>}
    <div className="compact-seat-picker">
      <label className="form-label" htmlFor="available-seat">Choose an available seat</label>
      <select id="available-seat" className="form-select" value={selected} disabled={ended || offline || occupied.length === chairs.length}
        onChange={event => select(event.target.value)}>
        <option value="" disabled>Select a seat</option>
        {chairs.filter(chair => !occupied.includes(chair.id)).map(chair => <option key={chair.id} value={chair.id}>{chair.id}</option>)}
      </select>
    </div>
    <div className="map-tools"><small>Empty chair · Available　 <b className="text-success">Green · Selected</b>　 Seated figure · Occupied</small>
      <div className="btn-group"><button className="btn btn-light" aria-label="Zoom out" disabled={zoom===1} onClick={()=>setZoom(zoom-.5)}>−</button><button className="btn btn-light" onClick={()=>{setZoom(1);viewport.current.scrollTo(0,0)}}>Reset view</button><button className="btn btn-light" aria-label="Zoom in" disabled={zoom===3} onClick={()=>setZoom(zoom+.5)}>+</button></div></div>
    <div className="map-window" ref={viewport}><div className="room-map" style={{width:zoom*100+'%'}}>
      <img className="room-map-image" alt="" width="1672" height="941"
        src="/room-map-1672.jpg" srcSet="/room-map-960.jpg 960w, /room-map-1672.jpg 1672w"
        sizes={zoom === 1 ? '(max-width: 600px) 100vw, 1280px' : '1672px'} decoding="async" />
      {chairs.map(({id,x,y}) => <button key={id} className={'room-chair '+(selected===id?'selected':'')} style={{left:x/1672*100+'%',top:y/941*100+'%'}} title={id} aria-label={id+' '+(occupied.includes(id)?'occupied':'available')} disabled={ended || offline || occupied.includes(id)} onClick={()=>select(id)}>
        {occupied.includes(id) && <img src={occupiedSeat} alt="" width="96" height="105"/>}<span>{id}</span>
      </button>)}
    </div></div>
  </section>
}
