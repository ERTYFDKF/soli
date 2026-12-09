/**
 * Thinking is on by default for the model in model.ts and its tokens count toward max_tokens,
 * so this leaves room for the reasoning and for a long file edit in one response.
 * See https://platform.claude.com/docs/en/build-with-claude/thinking.
 */
export const MAX_TOKENS = 16384;

// limits the number of model responses that can be returned in a single request
export const MAX_RESPONSE_SEGMENTS = 2;
