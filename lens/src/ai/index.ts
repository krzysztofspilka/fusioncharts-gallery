/**
 * AI in Lens, with the model kept away from the numbers.
 *
 *   Conversation     one view's chat: local answers, or AI wording with Lens's figures
 *   describeView     the lexicon that goes to the model (never the rows, unless share "rows")
 *   toolSpecs        the eligible checks as tools
 *   runToolCall      a tool call validated and run exactly through the engine
 *   guardReply       the number guard
 *   createTransport  the host's endpoint or function, with timeouts and no redirects
 *   createChatDock   (src/ai/dock.ts) where the chat goes: beside the chart, in a target, or a sheet
 *
 * The payload and response contract is in src/types.ts ("AI chat") and README "AI".
 */
export { Conversation } from './conversation';
export type { ChatActivity, ChatHost, ConversationOptions } from './conversation';
export { AI_MAX_ROUNDS, AI_PROTOCOL, AI_ROUND_TIMEOUT_MS, AI_SHARED_ROWS, AiTransportError, readResponse } from './contract';
export { describeView, systemPrompt, toolSpecs } from './describe';
export { allowClaim, emptyAllowed, figuresIn, guardReply, sentencesOf } from './guard';
export { runToolCall } from './tools';
export { createTransport } from './transport';
export type { Transport } from './transport';
