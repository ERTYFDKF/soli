import { createAnthropic } from '@ai-sdk/anthropic';

/**
 * A retired model id answers 404 not_found_error before the stream starts.
 * Rows of https://platform.claude.com/docs/en/about-claude/model-deprecations read on 2026-12-09:
 * state row "claude-sonnet-5-5 | Active | N/A | Not sooner than September 28, 2027",
 * replacement row "October 28, 2025 | claude-3-5-sonnet-20240620 | claude-sonnet-5-5",
 * retirement row "November 30, 2026 | claude-sonnet-4-5-20250929 | claude-sonnet-5-5".
 * The models overview page lists the same string as the Claude API ID and the alias of Claude Sonnet 5.5.
 */
const MODEL_ID = 'claude-sonnet-5-5';

export function getAnthropicModel(apiKey: string) {
  const anthropic = createAnthropic({
    apiKey,
  });

  return anthropic(MODEL_ID);
}
