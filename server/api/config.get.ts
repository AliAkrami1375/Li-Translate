export default defineEventHandler(() => {
  const cfg = useRuntimeConfig()
  return {
    transcriptionModel: cfg.transcriptionModel,
    translationModel: cfg.translationModel,
    configured: Boolean(cfg.openrouterApiKey)
  }
})
