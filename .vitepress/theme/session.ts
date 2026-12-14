import { reactive } from 'vue'

// The console the "Try it" panel signs in through. Local dev: the business
// admin portal on :5182. Built into the bundle; public, not a secret.
export const portalUrl = (import.meta.env.VITE_PORTAL_URL as string | undefined) || 'https://app.keenvector.in'

export interface DocsKey {
  name: string
  prefix: string
}

// Kept in memory only: a reload signs the docs out, and the console's own
// refresh token never leaves the console. The access token is short-lived.
export const session = reactive({
  token: '',
  gateway: '',
  email: '',
  keys: [] as DocsKey[],
})

export function signOut() {
  Object.assign(session, { token: '', gateway: '', email: '', keys: [] })
}

// Opens the console's /docs-auth in a popup. It posts the session back to
// this origin only; anything from another origin is ignored.
export function signIn() {
  const origin = new URL(portalUrl).origin
  const onMessage = (e: MessageEvent) => {
    if (e.origin !== origin || e.data?.type !== 'keenvector-docs-auth') return
    window.removeEventListener('message', onMessage)
    Object.assign(session, { token: e.data.token, gateway: e.data.gateway, email: e.data.email, keys: e.data.keys ?? [] })
  }
  window.addEventListener('message', onMessage)
  window.open(`${portalUrl}/docs-auth`, 'keenvector-docs-auth', 'width=480,height=640')
}
