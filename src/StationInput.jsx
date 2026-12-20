import { useEffect, useMemo, useRef, useState } from 'react'
import './StationInput.css'

// Loaded once and shared by every StationInput on the page.
let stationsPromise = null
function loadStations() {
  if (!stationsPromise) {
    stationsPromise = fetch('/api/stations')
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => {
        stationsPromise = null // allow a retry on the next mount
        return []
      })
  }
  return stationsPromise
}

// Lower number = better match. null = no match.
function score(station, q) {
  const name = station.name.toLowerCase()
  const code = station.code.toLowerCase()
  if (code === q) return 0
  if (name === q) return 1
  if (name.startsWith(q)) return 2
  if (name.split(/[\s-]+/).some((w) => w.startsWith(q))) return 3 // "egmore" -> "Chennai Egmore"
  if (code.startsWith(q)) return 4
  if (name.includes(q)) return 5
  return null
}

export default function StationInput({ label, value, onChange, placeholder }) {
  const [stations, setStations] = useState([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const nameCount = useRef({})

  useEffect(() => {
    let alive = true
    loadStations().then((list) => {
      if (!alive) return
      const counts = {}
      list.forEach((s) => {
        const k = s.name.toLowerCase()
        counts[k] = (counts[k] || 0) + 1
      })
      nameCount.current = counts
      setStations(list)
    })
    return () => {
      alive = false
    }
  }, [])

  const matches = useMemo(() => {
    const q = value.trim().toLowerCase()
    if (!q) return []
    return stations
      .map((s) => ({ s, sc: score(s, q) }))
      .filter((x) => x.sc !== null)
      .sort((a, b) => a.sc - b.sc || a.s.name.localeCompare(b.s.name))
      .slice(0, 8)
      .map((x) => x.s)
  }, [stations, value])

  const pick = (s) => {
    // The engine accepts a code or an exact name. If two stations share a
    // name (or the name is blank), send the code so the choice is unambiguous.
    const dup = nameCount.current[s.name.toLowerCase()] > 1
    onChange(dup || !s.name ? s.code : s.name)
    setOpen(false)
  }

  const onKeyDown = (e) => {
    if (!open || matches.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (a + 1) % matches.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a - 1 + matches.length) % matches.length)
    } else if (e.key === 'Enter') {
      e.preventDefault() // don't submit the form while choosing
      pick(matches[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <label>
      {label}
      <div className="station-field">
        <input
          value={value}
          onChange={(e) => {
            onChange(e.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          required
        />
        {open && matches.length > 0 && (
          <ul className="station-list" role="listbox">
            {matches.map((s, i) => (
              <li
                key={s.code}
                role="option"
                aria-selected={i === active}
                className={i === active ? 'active' : ''}
                onMouseDown={(e) => {
                  e.preventDefault() // keep focus so blur doesn't close it first
                  pick(s)
                }}
                onMouseEnter={() => setActive(i)}
              >
                <span>{s.name || s.code}</span>
                <small>{s.code}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
    </label>
  )
}