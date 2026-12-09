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

/**
 * This model answers 400 to a request that carries temperature, top_p or top_k, and ai@4 writes
 * temperature 0 into every call it makes, so the fields are removed here, after the SDK builds the
 * body. See https://platform.claude.com/docs/en/build-with-claude/thinking for the sampling rule.
 */
const withoutSamplingParameters: typeof fetch = (input, init) => {
  if (typeof init?.body === 'string') {
    const body = JSON.parse(init.body);

    delete body.temperature;
    delete body.top_p;
    delete body.top_k;

    init = { ...init, body: JSON.stringify(body) };
  }

  return fetch(input, init);
};

export function getAnthropicModel(apiKey: string) {
  const anthropic = createAnthropic({
    apiKey,
    fetch: withoutSamplingParameters,
  });

  return anthropic(MODEL_ID);
}
