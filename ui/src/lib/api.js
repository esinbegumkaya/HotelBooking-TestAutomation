export const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

async function request(path, options = {}) {
  if (!API) throw new Error('API base URL not configured')
  const res = await fetch(API + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  })
  if (!res.ok) {
    const err = new Error('HTTP ' + res.status)
    err.status = res.status
    throw err
  }
  return res.status === 204 ? null : res.json()
}

export const api = {
  hotels: () => request('/hotels'),
  hotel: id => request('/hotels/' + encodeURIComponent(id)),
  cities: () => request('/cities'),
  booking: id => request('/bookings/' + encodeURIComponent(id)),
  createBooking: body => request('/bookings', { method: 'POST', body: JSON.stringify(body) }),
  cancelBooking: id => request('/bookings/' + encodeURIComponent(id), { method: 'DELETE' })
}

// Small wrappers so pages never crash on corrupt or missing storage.
export const store = {
  get(key, fallback = {}) {
    try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback } catch { return fallback }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* private mode */ }
  }
}

export function go(hash) { window.location.hash = hash }

export function hashParams() {
  return new URLSearchParams(window.location.hash.split('?')[1] || '')
}
