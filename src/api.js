// Small fetch helper: turns "Failed to fetch" into a readable message.
export async function postJson(path, body) {
  let res
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Cannot reach the BETWEEN server. Is the backend running?')
  }
  const data = await res.json().catch(() => null)
  return { ok: res.ok, status: res.status, data }
}
