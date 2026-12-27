import { defaults } from './sound.js'
import { S } from './layout.js'

const key = 'one-last-scuff:v1'
function validRoom(i) {
  return Number.isInteger(i) && i >= 0 && i <= 3
}
const blank = () => ({ unlock: 0, records: [null, null, null, null], save: null, options: { ...defaults } })
export class Progress {
  constructor(store) {
    this.data = blank()
    this.saving = false
    try {
      this.store = store ?? window.localStorage
      const raw = this.store.getItem(key)
      if (raw) this.read(JSON.parse(raw))
      this.saving = true
    } catch {
      /* In private frames the same session still works in memory. */
    }
  }
  read(data) {
    if (!validRoom(data?.unlock)) return
    this.data.unlock = data.unlock
    for (let k of Object.keys(defaults)) {
      const v = data.options?.[k]
      if (typeof v === typeof defaults[k] && (typeof v !== 'number' || (v >= 0 && v <= 100)))
        this.data.options[k] = v
    }
    for (let i = 0; i < 4; i++) {
      const rec = data.records?.[i]
      if (rec && Number.isSafeInteger(rec.best) && rec.best > 0)
        this.data.records[i] = {
          best: rec.best,
          clean: Boolean(rec.clean),
          count: Number.isSafeInteger(rec.count) && rec.count > 0 ? rec.count : 1,
        }
    }
    const save = data.save
    if (
      !save ||
      !Array.isArray(save.s) ||
      save.s.length !== S.SIZE ||
      !save.s.every(Number.isFinite) ||
      save.s[S.VERSION] !== S.ABI ||
      !Number.isSafeInteger(save.s[S.TICK]) ||
      save.s[S.TICK] < 1 ||
      !validRoom(save.s[S.ROOM]) ||
      save.s[S.ROOM] > data.unlock ||
      !Array.isArray(save.points) ||
      save.points.length > 7200 ||
      save.points.some(
        (a) =>
          !Array.isArray(a) || a.length !== 7 || !a.every((n) => Number.isFinite(n) && Math.abs(n) < 1e9)
      )
    )
      return
    this.data.save = save
  }
  write() {
    if (!this.store) return
    try {
      this.store.setItem(key, JSON.stringify(this.data))
      this.saving = true
    } catch {
      this.saving = false
    }
  }
  checkpoint(s, tracks) {
    if (!s[S.TICK] || s[S.END]) return
    this.data.save = {
      s: Array.from(s),
      points: tracks.points.map((p) => p.map((n) => Math.round(n * 10) / 10)),
    }
    this.write()
  }
  complete(s) {
    if (!s[S.END]) return
    const room = s[S.ROOM],
      old = this.data.records[room]
    this.data.records[room] = {
      best: Math.min(s[S.TICK], old?.best ?? Infinity),
      clean: Boolean(s[S.CLEAN_RUN] || old?.clean),
      count: (old?.count || 0) + 1,
    }
    this.data.unlock = s[S.UNLOCK]
    this.data.save = null
    this.write()
  }
}

export function time(ticks) {
  const sec = Math.floor(ticks / 60)
  return [Math.floor(sec / 60), sec % 60].map((n) => String(n).padStart(2, '0')).join(':')
}
