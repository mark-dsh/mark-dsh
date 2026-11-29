// DeepSeek speech synthesis (api.deepseek.com/v1/tools/tts) for the voice chat's own
// reading. A paid call on the official endpoint only, billed on the user's DeepSeek
// API key — never the account sign-in — and off until the user selects it: the default
// is the browser's own engine, so nothing is spent unless the preference says so.
// https://api-docs.deepseek.com/guides/tts.md
//
// Check the provider profile, catalog and any launch-environment layers the host
// exposes before resolving the key through the `credentials` seam. A model route
// pointing outside api.deepseek.com must not lend its key to the official endpoint.
// Same shape as store.js' `own`, kept here so this module has no import of its own: it
// is the one host file the offline criterion can load headless.
const own = (table, key) => (table != null && Object.hasOwn(table, key) ? table[key] : undefined)

const OFFICIAL_ORIGIN = 'https://api.deepseek.com'
const DEFAULT_REF = 'DEEPSEEK_API_KEY'
const PROVIDER = 'deepseek-official'
const TTS_VOICES = ['stella', 'tide']

// The API's own caps: 10,000 billed characters (a CJK char bills as 2) and a 64 KiB
// request body. Local caps do not exceed either so a call cannot be cut mid-speech.
const TTS_BILLED_MAX = 10_000
const TTS_BODY_MAX = 60 * 1024
const TTS_MAX_BYTES = 40 * 1024 * 1024
const TTS_TIMEOUT_MS = 300_000

const billedLength = text => [...text].reduce((total, char) => total + (/\p{Script=Han}/u.test(char) ? 2 : 1), 0)

const invalid = message => Object.assign(new Error(message), { code: 'bot/invalid' })
const unavailable = message => Object.assign(new Error(message), { code: 'bot/unavailable' })
const refused = message => Object.assign(new Error(message), { code: 'bot/refused' })

// The env override the DeepSeek adapter reads, frozen at module load. DSH's adapter
// reads a snapshot taken when the process started, not the live environment. Keep our
// own load-time copy for hosts without that service, so an override cleared after
// startup is still evidence.
const BASE_URL_ENV = 'DEEPSEEK_BASE_URL'
const LAUNCH_SOURCES = ['process', 'project-env', 'user-env']
const originOf = (raw) => {
  if (typeof raw !== 'string' || raw.trim() === '') return undefined
  try { return new URL(raw).origin } catch { return 'unparseable' }
}
const BOOT_ENV_ORIGIN = originOf(typeof process === 'object' ? process.env?.[BASE_URL_ENV] : undefined)

// A provider can move its endpoint per model, not only per provider: DSH's own Models
// page writes a baseURL on the model. Every such field is an endpoint the credential
// could travel to, so all of them are read before a shared one is let out.
const modelOrigins = (entry, profile) => {
  const found = []
  const take = (model) => {
    if (model === null || typeof model !== 'object') return
    found.push(originOf(model.baseURL), originOf(model.endpoint))
  }
  for (const source of [entry?.models, profile?.models]) {
    if (Array.isArray(source)) source.forEach(take)
    else if (source !== null && typeof source === 'object') Object.values(source).forEach(take)
  }
  return found.filter(origin => origin !== undefined)
}

export const defaultServices = () => ({ tts: 'system', voice: 'stella' })

// What the user saved, cleaned into the shape the status answers. Unknown fields drop.
export function normalizeServices(input) {
  const out = {}
  if (input?.tts === 'deepseek' || input?.tts === 'system') out.tts = input.tts
  if (TTS_VOICES.includes(input?.voice)) out.voice = input.voice
  return out
}
const servicePrefs = rt => ({ ...defaultServices(), ...normalizeServices(rt.state?.prefs?.deepseekServices) })

const concat = (chunks) => {
  const size = chunks.reduce((total, chunk) => total + chunk.byteLength, 0)
  const out = new Uint8Array(size)
  let at = 0
  for (const chunk of chunks) { out.set(chunk, at); at += chunk.byteLength }
  return out
}

export function install(rt) {
  const { ctx } = rt
  const credentials = () => ctx.get?.('credentials')
  const isRef = value => /^[A-Za-z_][A-Za-z0-9_]*$/.test(value)

  // The official DeepSeek route may point somewhere else — a gateway the user gave a
  // baseURL in settings. Then its stored key is that gateway's, and must not go to
  // api.deepseek.com, not even when it happens to be named DEEPSEEK_API_KEY.
  // Which credential these services may spend: every layer that can move the DeepSeek
  // route is asked, and any layer that points somewhere other than api.deepseek.com
  // refuses the call. A provider that references the same credential shares it, and a
  // shared credential only goes out when that provider's endpoint is provably official —
  // an adapter can name the key and route elsewhere without ever naming an endpoint.
  // With no evidence either way the route is taken as official.
  //
  function routeLayers(entry, official = false) {
    const service = ctx.get?.('launchEnvironment')
    const names = new Set(entry?.baseURLEnv ?? [])
    if (official) names.add(BASE_URL_ENV)
    const layers = []
    const add = (layer, read) => {
      let origin
      // A failed host read is not evidence of a clean route. Don't expose the host error.
      try { origin = originOf(read()?.value) } catch { origin = 'unparseable' }
      if (origin !== undefined) layers.push([layer, origin])
    }
    for (const name of names) {
      const layer = `${name} in the DSH launch snapshot`
      if (typeof service?.getFrom === 'function') {
        // A combined read would hide lower layers behind the highest-priority value.
        for (const source of LAUNCH_SOURCES) add(`${layer}: ${source}`, () => service.getFrom(name, [source]))
      } else {
        add(layer, () => service?.get?.(name))
      }
      const live = originOf(typeof process === 'object' ? process.env?.[name] : undefined)
      if (live !== undefined) layers.push([`${name} now`, live])
    }
    if (official && BOOT_ENV_ORIGIN !== undefined) layers.push([`${BASE_URL_ENV} when this plugin loaded`, BOOT_ENV_ORIGIN])
    return layers
  }

  function keyRoute() {
    let ref = DEFAULT_REF
    const providers = ctx.llm?.listConfigurableProviders?.() ?? []
    const entry = providers.find(candidate => candidate.provider === PROVIDER)
    const sections = providers.length === 0 ? [] : ctx.get?.('settings')?.describe?.({ redactSecrets: true }) ?? []
    const profileOf = candidate => candidate?.settingsPath.reduce(
      (value, key) => value?.[key], sections.find(row => row.ns === candidate.settingsNs)?.value,
    )
    const profile = profileOf(entry)
    if (typeof profile?.apiKeyEnv === 'string' && isRef(profile.apiKeyEnv)) ref = profile.apiKeyEnv

    // Collect every veto, then decide once.
    const vetoes = []
    const profileURL = typeof profile?.baseURL === 'string' && profile.baseURL.trim() !== '' ? profile.baseURL : undefined
    if (profileURL !== undefined) {
      const origin = originOf(profileURL)
      if (origin !== OFFICIAL_ORIGIN) vetoes.push([origin, 'Settings → Models'])
    }
    for (const [layer, origin] of routeLayers(entry, true)) {
      if (origin !== OFFICIAL_ORIGIN) vetoes.push([origin, layer])
    }
    const defaultOrigin = originOf(entry?.defaultBaseURL)
    if (defaultOrigin !== undefined && defaultOrigin !== OFFICIAL_ORIGIN) vetoes.push([defaultOrigin, 'the provider default'])

    if (vetoes.length > 0) {
      const [origin, layer] = vetoes[0]
      return {
        blocked: `the DeepSeek model route points at ${origin === 'unparseable' ? 'an unreadable endpoint' : origin} (from ${layer}), so the credential ${ref} belongs to that endpoint. Point every layer at api.deepseek.com to turn speech synthesis on`,
      }
    }

    // A credential named in an environment is one entry whatever its case — on Windows
    // `deepseek_api_key` and `DEEPSEEK_API_KEY` resolve to the same variable. A name that
    // is not a variable (a managed file's) stays case-sensitive.
    const sameCredential = (left, right) => {
      if (typeof left !== 'string' || typeof right !== 'string') return false
      if (left === right) return true
      return isRef(left) && isRef(right) && left.toLowerCase() === right.toLowerCase()
    }

    // A configured route can inherit the credential from the launch environment without
    // ever writing apiKeyEnv: `nativeAuth.env` names the variables the adapter reads. That
    // is the same credential by another door — a gateway route inheriting DEEPSEEK_API_KEY
    // would spend this key on api.deepseek.com — so inherited names are collected too.
    //
    // DSH hands `env` over as an array. Reading it as a single value dropped every entry
    // (they are not strings), which is the same "could not read it, so treat it as absent"
    // mistake this check exists to stop — so both shapes are read, and a value that is
    // neither shape is ignored on purpose rather than folded into "no conflict".
    const nameList = value => (Array.isArray(value) ? value : [value]).filter(name => typeof name === 'string' && name !== '')
    const inheritedRefs = (candidate) => {
      const auth = candidate?.nativeAuth
      return [...nameList(auth?.env), ...nameList(auth?.envs)]
    }

    // An unconfigured catalog entry references nothing, so it is not evidence of
    // ownership — a dormant row in the catalog must never refuse a real route. A
    // configured route that names this very credential, explicitly or by inheritance,
    // shares it.
    for (const candidate of providers) {
      if (candidate.provider === PROVIDER) continue
      const otherProfile = profileOf(candidate)
      const configured = otherProfile !== undefined
      // DSH only falls back to native auth when the profile does not name a credential, so
      // an explicit apiKeyEnv settles it: reading nativeAuth.env alongside one refused a
      // gateway that had configured its own key — a false refusal invented by this check.
      const explicitRef = typeof otherProfile?.apiKeyEnv === 'string' && otherProfile.apiKeyEnv !== ''
      const inherited = configured && !explicitRef ? inheritedRefs(candidate).find(name => sameCredential(name, ref)) : undefined
      if (!sameCredential(otherProfile?.apiKeyEnv, ref) && inherited === undefined) continue
      // The key about to be spent is that provider's too. It may only go out when that
      // provider's endpoint is provably api.deepseek.com: an adapter that names the key
      // and never names its endpoint (opencode-go) proves nothing, so a missing endpoint
      // is a conflict rather than a clean route.
      const stated = [
        originOf(otherProfile.baseURL),
        originOf(candidate.defaultBaseURL),
        // A model-level override wins over the provider row at call time, so it is
        // exactly the field a shared credential must clear.
        ...modelOrigins(candidate, otherProfile),
      ].filter(origin => origin !== undefined)
      // Both the catalog row and the saved profile can name endpoint variables; the
      // layers are asked for every name either of them gives.
      const endpointNames = [...(candidate.baseURLEnv ?? []), ...(otherProfile.baseURLEnv ?? [])]
        .filter(name => typeof name === 'string')
      const evidence = [...stated, ...routeLayers({ baseURLEnv: endpointNames }).map(([, origin]) => origin)]
      if (evidence.length > 0 && evidence.every(origin => origin === OFFICIAL_ORIGIN)) continue
      const how = inherited !== undefined && !sameCredential(otherProfile?.apiKeyEnv, ref)
        ? `inherits ${ref} from ${inherited} in its launch environment`
        : `explicitly uses ${ref}`
      return { blocked: `the non-official provider ${candidate.provider} ${how}, and its endpoint is not provably ${OFFICIAL_ORIGIN}. Configure an independent official credential under Settings → Models` }
    }
    return { ref }
  }

  async function describeKey() {
    const route = keyRoute()
    if (route.blocked !== undefined) {
      return { ref: DEFAULT_REF, configured: false, reason: `全能 cannot tell the DeepSeek key from another server's: ${route.blocked}.` }
    }
    const creds = credentials()
    if (creds === undefined) return { ref: route.ref, configured: false, reason: 'This DSH has no credential store.' }
    const info = await creds.describe(route.ref).catch(() => undefined)
    return { ref: route.ref, configured: info?.configured === true }
  }

  // The value itself, resolved only at call time (a changed key reaches the next call).
  async function resolveKey() {
    const key = await describeKey()
    if (key.configured !== true) {
      throw unavailable(key.reason ?? `The DeepSeek API key (${key.ref}) is not set. Add it under Settings → Models; text to speech bills that key directly on api.deepseek.com.`)
    }
    const resolved = await credentials().resolve(key.ref).catch(() => undefined)
    if (resolved?.value === undefined) throw unavailable(`The DeepSeek API key (${key.ref}) could not be read.`)
    return { value: resolved.value, ref: key.ref }
  }

  // Upstream failures answer with the HTTP status and a fixed phrase per status; the
  // body may quote the request or the key, so nothing from it crosses into the answer.
  const STATUS_TEXT = {
    400: 'the request was refused',
    401: 'the DeepSeek API key was not accepted',
    402: 'the account balance is not enough for this call',
    429: 'too many calls in progress — try again',
    500: 'the service could not process the text',
    503: 'the service is busy — try again later',
    504: 'the service ran out of time',
  }
  const statusDetail = status => ` — ${STATUS_TEXT[status] ?? 'the service reported an error'}`

  // One request: a single deadline covers the headers and the whole body read; the
  // caller's signal and the module unload both cancel it. Redirects are refused
  // outright — the key must never leave api.deepseek.com.
  const lifetime = new AbortController()
  ctx.effect(() => () => { lifetime.abort(new Error('mark-bot stopped')) }, 'mark-bot: deepseek services')
  async function requestService(path, init = {}, { timeoutMs, signal } = {}) {
    lifetime.signal.throwIfAborted()
    signal?.throwIfAborted?.()
    const { value: key, ref: keyRef } = await resolveKey()
    const deadline = new AbortController()
    const timer = timeoutMs === undefined ? undefined : setTimeout(() => deadline.abort(new Error('DeepSeek did not answer in time')), timeoutMs)
    const combined = AbortSignal.any([lifetime.signal, deadline.signal, ...(signal === undefined ? [] : [signal])])
    let response
    try {
      response = await fetch(`${OFFICIAL_ORIGIN}${path}`, {
        ...init,
        headers: { authorization: `Bearer ${key}`, ...init.headers },
        signal: combined,
        redirect: 'error',
      })
    } catch (error) {
      clearTimeout(timer)
      // Never rethrow what fetch threw: it can carry the request (and its headers, the
      // Authorization one included) on `error.cause`, and channel.js answers with the
      // message verbatim. Everything leaves as a fixed phase plus the abort reason's
      // class, and nothing greppable for a key.
      if (combined.aborted) {
        const why = combined.reason?.message === 'DeepSeek did not answer in time'
          ? 'DeepSeek did not answer in time'
          : 'the answer was cancelled'
        throw refused(`Speech synthesis stopped: ${why}.`)
      }
      const kind = error?.name === 'TypeError' ? 'the connection failed' : 'the request failed'
      throw refused(`Speech synthesis could not be sent — ${kind}.`)
    }
    const read = async (maxBytes) => {
      const reader = response.body?.getReader?.()
      if (reader === undefined) return new Uint8Array(await response.arrayBuffer())
      const chunks = []
      let size = 0
      for (;;) {
        const { done: ended, value } = await reader.read()
        if (ended) break
        size += value.byteLength
        if (size > maxBytes) {
          await reader.cancel().catch(() => {})
          throw refused(`DeepSeek returned more data than expected (over ${Math.floor(maxBytes / 1024 / 1024)} MiB)`)
        }
        chunks.push(value)
      }
      return concat(chunks)
    }
    const done = () => {
      clearTimeout(timer)
      void response.body?.cancel?.().catch(() => {})
    }
    return { response, read, done, ref: keyRef }
  }

  // The last answer the endpoint gave for this key: 'auth' after a 401 or 403, 'balance'
  // after a 402, cleared by any accepted call. "Configured" says a key exists; "ready"
  // also needs it to work.
  // What the endpoint last said about a credential: 'auth' after a 401 or 403, 'balance'
  // after a 402. Recorded per ref, so a different key starts clean and the same one keeps
  // its verdict until the retry action below.
  let lastKeyFailure

  // ---- Text to speech -----------------------------------------------------------
  async function synthesize(body, signal) {
    const prefs = servicePrefs(rt)
    if (prefs.tts !== 'deepseek') throw unavailable('DeepSeek text-to-speech is off. Turn it on in 全能 settings.')
    const text = typeof body?.text === 'string' ? body.text : ''
    if (text.trim() === '') throw invalid('Give the text to read')
    const voice = body?.voice === undefined ? prefs.voice : String(body.voice)
    if (!TTS_VOICES.includes(voice)) throw invalid(`Voice must be one of ${TTS_VOICES.join(', ')}`)
    const billed = billedLength(text)
    if (billed > TTS_BILLED_MAX) throw invalid(`The text is too long to read in one go (${billed} billed characters; at most ${TTS_BILLED_MAX}). Split it into shorter parts.`)
    const requestBody = { text, voice_id: voice, format: 'wav' }
    if (Buffer.byteLength(JSON.stringify(requestBody)) > TTS_BODY_MAX) throw invalid('The text is too long to send in one request')
    const call = await requestService('/v1/tools/tts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(requestBody),
    }, { timeoutMs: TTS_TIMEOUT_MS, signal })
    if (!call.response.ok) {
      call.done()
      if (call.response.status === 401 || call.response.status === 403) lastKeyFailure = { kind: 'auth', ref: call.ref }
      else if (call.response.status === 402) lastKeyFailure = { kind: 'balance', ref: call.ref }
      throw refused(`Speech synthesis failed (HTTP ${call.response.status})${statusDetail(call.response.status)}`)
    }
    lastKeyFailure = undefined
    let audio
    try {
      audio = await call.read(TTS_MAX_BYTES)
    } catch (error) {
      // A body that dies mid-read (aborted stream, reset connection, over-cap) is a
      // classified refusal — the original error never leaves this module.
      if (error?.code === 'bot/refused') throw error
      throw refused('Speech synthesis could not be read back — the connection ended early.')
    } finally {
      call.done()
    }
    // The API cuts an in-flight synthesis off mid-stream. The WAV is checked as far
    // as the headers permit: RIFF/WAVE must be there, a finite declared size must be
    // met, and a declared data chunk must be whole. An unknown-length streaming
    // header (0xFFFFFFFF) is not a failure on its own.
    if (audio.byteLength < 12 || String.fromCharCode(...audio.subarray(0, 4)) !== 'RIFF' || String.fromCharCode(...audio.subarray(8, 12)) !== 'WAVE') {
      throw refused('Speech synthesis returned no audio')
    }
    const view = new DataView(audio.buffer, audio.byteOffset, audio.byteLength)
    const riffSize = view.getUint32(4, true)
    if (riffSize !== 0 && riffSize !== 0xFFFFFFFF && riffSize + 8 > audio.byteLength) {
      throw refused('Speech synthesis ended early; try again')
    }
    let at = 12
    let sawData
    while (at + 8 <= audio.byteLength) {
      const id = String.fromCharCode(...audio.subarray(at, at + 4))
      const size = view.getUint32(at + 4, true)
      if (id === 'data') sawData = { at, size }
      at += 8 + size + (size % 2)
    }
    if (sawData === undefined || (sawData.size !== 0xFFFFFFFF && audio.byteLength < sawData.at + 8 + sawData.size)) {
      throw refused('Speech synthesis ended early; try again')
    }
    return { audioBase64: Buffer.from(audio.buffer, audio.byteOffset, audio.byteLength).toString('base64'), mediaType: 'audio/wav' }
  }

  // The way back from a refused key or an empty balance: drop the recorded verdict so the
  // next call is tried again. Nothing is spent here to check it, so the answer stays
  // honest — the pane may try, and a failure is recorded again on the spot.
  async function retryServices() {
    lastKeyFailure = undefined
    return servicesStatus()
  }

  async function servicesStatus() {
    const key = await describeKey()
    const prefs = servicePrefs(rt)
    // A refusal belongs to the credential it was seen on. A different one resolves to a
    // different ref and starts clean; the same ref keeps it until a retry.
    if (lastKeyFailure !== undefined && lastKeyFailure.ref !== key.ref) lastKeyFailure = undefined
    return {
      endpoint: OFFICIAL_ORIGIN,
      key,
      tts: {
        supported: true,
        enabled: prefs.tts === 'deepseek',
        configured: key.configured === true,
        // Ready is what the pane may act on: the preference names the paid voice and
        // the key behind it resolves. Anything less reads as system, with a reason.
        ready: prefs.tts === 'deepseek' && key.configured === true && lastKeyFailure === undefined,
        voices: [...TTS_VOICES],
        reason: key.configured !== true ? (key.reason ?? `The DeepSeek API key (${key.ref}) is not set`)
          : lastKeyFailure?.kind === 'auth' ? 'The DeepSeek API did not accept this key. Set a working key under Settings → Models, then retry.'
            : lastKeyFailure?.kind === 'balance' ? 'The DeepSeek balance is not enough for speech synthesis. Top it up, then retry.'
              : undefined,
      },
      preferences: prefs,
    }
  }

  async function updateServices(body) {
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      throw invalid('DeepSeek services config must be an object')
    }
    const previous = own(rt.state.prefs, 'deepseekServices')
    const current = previous ?? {}
    const next = { ...current }
    if (Object.hasOwn(body, 'tts')) {
      if (body.tts === null) delete next.tts
      else if (body.tts === 'deepseek' || body.tts === 'system') next.tts = body.tts
      else throw invalid('tts must be "deepseek", "system" or null')
    }
    if (Object.hasOwn(body, 'voice')) {
      if (body.voice === null) delete next.voice
      else if (TTS_VOICES.includes(body.voice)) next.voice = body.voice
      else throw invalid(`voice must be ${TTS_VOICES.join(' or ')} or null`)
    }
    const cleaned = normalizeServices(next)
    if (Object.keys(cleaned).length === 0) delete rt.state.prefs.deepseekServices
    else rt.state.prefs.deepseekServices = cleaned
    try {
      await rt.save()
      // Changing the preference is the user acting on the refusal: give them a fresh try.
      lastKeyFailure = undefined
    } catch (error) {
      if (previous === undefined) delete rt.state.prefs.deepseekServices
      else rt.state.prefs.deepseekServices = previous
      throw error
    }
    return servicesStatus()
  }

  async function deepseekEndpoint(endpoint, body, signal) {
    await rt.load()
    switch (endpoint) {
      case 'deepseek-services': return servicesStatus()
      case 'deepseek-services-retry': return retryServices()
      case 'deepseek-services-config': return updateServices(body ?? {})
      case 'deepseek-synthesize': return synthesize(body, signal)
      default:
        throw invalid(`Unknown endpoint ${endpoint}`)
    }
  }

  Object.assign(rt, { servicesStatus, deepseekEndpoint, servicePrefs: () => servicePrefs(rt) })
}
