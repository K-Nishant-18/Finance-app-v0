export type AuthUser = { id: number; email: string; displayName: string }
export type AuthResponse = { accessToken: string; expiresIn: number; user: AuthUser }

let accessToken: string | null = null
let activeUser: AuthUser | null = null
let refreshInFlight: Promise<string | null> | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
  if (!token) activeUser = null
}

export function getCurrentUser() {
  return activeUser
}

async function refreshAccessToken() {
  if (!refreshInFlight) {
    refreshInFlight = fetch('/api/v1/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    }).then(async (response) => {
      if (!response.ok) return null
      const result = (await response.json()) as AuthResponse
      accessToken = result.accessToken
      activeUser = result.user
      return accessToken
    }).catch(() => null).finally(() => {
      refreshInFlight = null
    })
  }
  return refreshInFlight
}

export async function logoutSession() {
  try {
    await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' })
  } finally {
    setAccessToken(null)
  }
}

export async function authenticate(path: 'login' | 'register', payload: Record<string, string>) {
  const response = await fetch(`/api/v1/auth/${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.detail ?? body.message ?? 'Unable to sign in. Please try again.')
  const result = body as AuthResponse
  setAccessToken(result.accessToken)
  activeUser = result.user
  return result
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const send = (token: string | null) => fetch(path, {
    ...init,
    headers: {
      ...(init.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })

  let response = await send(accessToken)
  if (response.status === 401 && !path.startsWith('/api/v1/auth/')) {
    const token = await refreshAccessToken()
    if (token) response = await send(token)
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.detail ?? body.message ?? `Request failed (${response.status})`)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export async function apiTextStream(path: string, payload: unknown): Promise<Response> {
  const send = (token: string | null) => fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  })

  let response = await send(accessToken)
  if (response.status === 401) {
    const token = await refreshAccessToken()
    if (token) response = await send(token)
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.error ?? body.message ?? `Request failed (${response.status})`)
  }
  return response
}

export async function restoreSession() {
  const token = await refreshAccessToken()
  return token
}

export async function endSession() {
  return logoutSession()
}

export type FinanceNote = { id: number; title: string; content: string; createdAt: string; updatedAt: string }
export type NoteDraft = { title: string; content: string }
export const listNotes = () => apiRequest<FinanceNote[]>('/api/v1/notes')
export const saveNote = (id: number | null, note: NoteDraft) => apiRequest<FinanceNote>(id === null ? '/api/v1/notes' : `/api/v1/notes/${id}`, { method: id === null ? 'POST' : 'PUT', body: JSON.stringify(note) })
export const deleteNote = (id: number) => apiRequest<void>(`/api/v1/notes/${id}`, { method: 'DELETE' })

export async function apiDownload(path: string) {
  const send=(token:string|null)=>fetch(path,{headers:token?{Authorization:`Bearer ${token}`}:{}})
  let response=await send(accessToken)
  if(response.status===401){const token=await refreshAccessToken();if(token)response=await send(token)}
  if(!response.ok)throw new Error(`Download failed (${response.status})`)
  return response.blob()
}
