async function initVoice() {
  const { createEspeak } = await import('@spelling-creator/spellophone/browser')
  const voice = await createEspeak({ dataUrl: '/techroots-voice/', languages: ['en', 'te'] })
  voice.setVoice('te')
  return voice
}
let voicePromise: ReturnType<typeof initVoice> | undefined
export function playTelugu(parts: string[], speed: number, done: () => void, fail: () => void) {
  const context = new AudioContext()
  let ended = false
  function close() {
    ended = true
    void context.close().catch(() => {})
  }
  function failed() {
    if (ended) return
    close()
    fail()
  }
  voicePromise ??= initVoice().catch(error => { voicePromise = undefined; throw error })
  const timeout = window.setTimeout(failed, 20000)
  void Promise.all([voicePromise, context.resume()]).then(([voice]) => {
    clearTimeout(timeout)
    function next() {
      if (ended) return
      const part = parts.shift()
      if (!part) { close(); done(); return }
      try {
        const { samples, sampleRate } = voice.synthesize(part, { rate: Math.round(140 * speed), wordGap: 3 })
        if (!samples.length) { queueMicrotask(next); return }
        const buffer = context.createBuffer(1, samples.length, sampleRate)
        const channel = buffer.getChannelData(0)
        for (let i = 0; i < samples.length; i++) channel[i] = samples[i] / 32768
        const source = context.createBufferSource()
        source.buffer = buffer
        source.connect(context.destination)
        source.onended = next
        source.start(context.currentTime + (/[.?!।]$/.test(part) ? 0.15 : 0.06))
      } catch { failed() }
    }
    next()
  }).catch(failed)
  return () => { clearTimeout(timeout); if (!ended) close() }
}
