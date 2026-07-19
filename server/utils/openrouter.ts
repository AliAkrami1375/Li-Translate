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

  const res = await $fetch<any>(`${cfg.openrouterBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: { ...orHeaders(cfg), 'Content-Type': 'application/json' },
    body
  })

  const content = res?.choices?.[0]?.message?.content
  if (typeof content !== 'string') {
    throw createError({ statusCode: 502, statusMessage: 'Empty response from translation model.' })
  }
  return content
}
