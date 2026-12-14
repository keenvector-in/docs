<script setup lang="ts">
import { computed, ref } from 'vue'
import { portalUrl, session, signIn, signOut } from '../session'

// Defaults come from the page, so each guide opens with its own example.
const props = withDefaults(defineProps<{
  channel?: string
  to?: string
  subject?: string
  body?: string
  template?: string
  language?: string
  params?: string
}>(), { channel: 'whatsapp', to: '', subject: '', body: 'Hello from the KeenVector docs', template: '', language: 'en', params: '' })

const channel = ref(props.channel)
const to = ref(props.to)
const subject = ref(props.subject)
const mode = ref(props.template ? 'template' : 'text')
const body = ref(props.body)
const template = ref(props.template)
const language = ref(props.language)
const params = ref(props.params)
const busy = ref(false)
const status = ref(0)
const result = ref('')

const request = computed(() => {
  const r: Record<string, unknown> = { channel: channel.value, to: to.value.trim() }
  if (channel.value === 'email') r.subject = subject.value
  if (channel.value === 'whatsapp' && mode.value === 'template') {
    const bodyParams = params.value.split(',').map((p) => p.trim()).filter(Boolean)
    r.template = { name: template.value.trim(), language: language.value.trim(), ...(bodyParams.length ? { body_params: bodyParams } : {}) }
  } else r.body = body.value
  return r
})

async function send() {
  busy.value = true
  result.value = ''
  try {
    const res = await fetch(`${session.gateway}/api/developer/test-message`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(request.value),
    })
    status.value = res.status
    const text = await res.text()
    try {
      result.value = JSON.stringify(JSON.parse(text), null, 2)
    } catch {
      result.value = text
    }
    // The access token is short-lived: on 401 sign out so the button shows again.
    if (res.status === 401) signOut()
  } catch (e) {
    status.value = 0
    result.value = `Could not reach KeenVector: ${(e as Error).message}`
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="kv-try">
    <div class="kv-try-head">
      <strong>Try it with your workspace</strong>
      <span v-if="session.token" class="kv-muted">
        {{ session.email }} · <a href="#" @click.prevent="signOut">Sign out</a>
      </span>
    </div>

    <template v-if="!session.token">
      <p class="kv-muted">
        Sign in with your KeenVector console account to send a real message from this page through
        <code>POST /v1/messages</code>, as your workspace. No API key goes into the browser.
      </p>
      <button class="kv-btn" @click="signIn">Sign in to try it</button>
    </template>

    <template v-else>
      <p class="kv-muted">
        <template v-if="session.keys.length">
          Your API keys:
          <span v-for="k in session.keys" :key="k.prefix" class="kv-key"><code>{{ k.prefix }}…</code> {{ k.name }}</span>
          — use the full key on your server.
        </template>
        <template v-else>
          No API keys yet. <a :href="`${portalUrl}/developer`" target="_blank" rel="noopener">Create one in the console</a> for your server.
        </template>
      </p>
      <form class="kv-form" @submit.prevent="send">
        <label>Channel
          <select v-model="channel">
            <option value="whatsapp">WhatsApp</option>
            <option value="instagram">Instagram</option>
            <option value="email">Email</option>
          </select>
        </label>
        <label>To <input v-model="to" required :placeholder="channel === 'email' ? 'you@example.com' : channel === 'whatsapp' ? '919876543210' : 'Instagram-scoped id'" /></label>
        <label v-if="channel === 'email'">Subject <input v-model="subject" required /></label>
        <label v-if="channel === 'whatsapp'">Type
          <select v-model="mode">
            <option value="text">Text (inside the 24-hour window)</option>
            <option value="template">Approved template</option>
          </select>
        </label>
        <template v-if="channel === 'whatsapp' && mode === 'template'">
          <label>Template <input v-model="template" required placeholder="order_update" /></label>
          <label>Language <input v-model="language" required /></label>
          <label>Body variables <input v-model="params" placeholder="Asha, #4471" /></label>
        </template>
        <label v-else>Body <textarea v-model="body" rows="3" required /></label>
        <button class="kv-btn" type="submit" :disabled="busy">{{ busy ? 'Sending…' : 'Send message' }}</button>
      </form>
      <div v-if="result">
        <p class="kv-muted">
          <strong>{{ status || 'Network error' }}</strong>
          <template v-if="status === 202"> Accepted: queued, not delivered yet. The delivery status arrives as a <code>message.status</code> webhook event.</template>
        </p>
        <pre class="kv-out"><code>{{ result }}</code></pre>
      </div>
    </template>
  </div>
</template>

<style scoped>
.kv-try { border: 1px solid var(--vp-c-divider); border-radius: 8px; padding: 16px; margin: 16px 0; background: var(--vp-c-bg-soft); }
.kv-try-head { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.kv-muted { color: var(--vp-c-text-2); font-size: 14px; }
.kv-key { margin-left: 6px; }
.kv-form { display: grid; gap: 10px; margin-top: 8px; }
.kv-form label { display: grid; gap: 4px; font-size: 14px; font-weight: 500; }
.kv-form input, .kv-form select, .kv-form textarea { border: 1px solid var(--vp-c-divider); border-radius: 6px; padding: 6px 8px; background: var(--vp-c-bg); font: inherit; }
.kv-btn { justify-self: start; border-radius: 6px; padding: 6px 14px; background: var(--vp-c-brand-1); color: var(--vp-c-white); font-weight: 600; }
.kv-btn:disabled { opacity: 0.6; }
.kv-out { margin-top: 8px; padding: 12px; border-radius: 6px; background: var(--vp-code-block-bg); overflow-x: auto; font-size: 13px; }
</style>
