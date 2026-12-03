// Re-export EVREN LLM API integration for backwards compatibility
export {
  generateChatResponse,
  isEvrenConfigured as isGeminiConfigured,
  isEvrenConfigured,
  type HistoryTurn,
  type PurchasedProductContext,
  type ChatGenerationOptions,
  type EvrenChatResult as GeminiChatResult,
} from "./evrenChat";
