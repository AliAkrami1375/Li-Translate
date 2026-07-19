interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export function openrouterConfig() {
  const cfg = useRuntimeConfig()
  if (!cfg.openrouterApiKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'OPENROUTER_API_KEY is not configured. Add it to your .env file.'
    })
  }
  return cfg
}

export function orHeaders(cfg: ReturnType<typeof useRuntimeConfig>): Record<string, string> {
  return {
    Authorization: `Bearer ${cfg.openrouterApiKey}`,
    'HTTP-Referer': cfg.appReferer,
    'X-Title': cfg.appTitle
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function withRetry<T>(
  fn: () => Promise<T>,
  opts: { retries?: number; onRetry?: (attempt: number, error: unknown) => void } = {}
): Promise<T> {
  const retries = opts.retries ?? 4
  let lastError: unknown
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn()
    } catch (err) {
      lastError = err
      if (attempt === retries) break
      opts.onRetry?.(attempt + 1, err)
      await sleep(Math.min(8000, 1000 * 2 ** attempt))
    }
  }
  throw lastError
}

export async function chatCompletion(
  messages: ChatMessage[],
  options: { model?: string; temperature?: number; jsonMode?: boolean } = {}
): Promise<string> {
  const cfg = openrouterConfig()
  const body: Record<string, unknown> = {
    model: options.model || cfg.translationModel,
    messages,
    temperature: options.temperature ?? 0.2
  }
  if (options.jsonMode) {
    body.response_format = { type: 'json_object' }
  }

  const res = await withRetry(() =>
    $fetch<any>(`${cfg.openrouterBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: { ...orHeaders(cfg), 'Content-Type': 'application/json' },
      body,
      timeout: 90000
    })
  )

  const content = res?.choices?.[0]?.message?.content
  if (typeof content !== 'string') {
    throw createError({ statusCode: 502, statusMessage: 'Empty response from translation model.' })
  }
  return content
}
