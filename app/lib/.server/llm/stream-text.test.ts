import { afterEach, describe, expect, it, vi } from 'vitest';
import { streamText } from './stream-text';

/**
 * Thinking is on by default for a current model, so its response starts with a
 * thinking block whose text is omitted.
 */
const ANTHROPIC_SSE = [
  [
    'message_start',
    {
      type: 'message_start',
      message: {
        id: 'msg_1',
        type: 'message',
        role: 'assistant',
        model: 'claude-sonnet-5-5',
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: 10, output_tokens: 1 },
      },
    },
  ],
  [
    'content_block_start',
    { type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '', signature: 'sig' } },
  ],
  ['content_block_delta', { type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: '' } }],
  [
    'content_block_delta',
    { type: 'content_block_delta', index: 0, delta: { type: 'signature_delta', signature: 'sig' } },
  ],
  ['content_block_stop', { type: 'content_block_stop', index: 0 }],
  ['content_block_start', { type: 'content_block_start', index: 1, content_block: { type: 'text', text: '' } }],
  ['content_block_delta', { type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: 'Hello' } }],
  ['content_block_delta', { type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: ' world' } }],
  ['content_block_stop', { type: 'content_block_stop', index: 1 }],
  [
    'message_delta',
    { type: 'message_delta', delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 5 } },
  ],
  ['message_stop', { type: 'message_stop' }],
]
  .map(([event, payload]) => `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`)
  .join('');

function stubAnthropicApi() {
  const requests: { url: string; headers: Record<string, string>; body: any }[] = [];

  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    requests.push({
      url: String(url),
      headers: init.headers as Record<string, string>,
      body: JSON.parse(String(init.body)),
    });

    return new Response(ANTHROPIC_SSE, { status: 200, headers: { 'content-type': 'text/event-stream' } });
  });

  return requests;
}

const env = { ANTHROPIC_API_KEY: 'test-key' } as Env;

describe('streamText', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the assistant text of a response that starts with a thinking block', async () => {
    stubAnthropicApi();

    const result = streamText([{ role: 'user', content: 'hi' }], env);

    expect(await result.toTextStreamResponse().text()).toBe('Hello world');
  });

  it('requests a served model and sends no beta header for a retired model family', async () => {
    const requests = stubAnthropicApi();

    const result = streamText([{ role: 'user', content: 'hi' }], env);
    await result.toTextStreamResponse().text();

    expect(requests).toHaveLength(1);
    expect(requests[0].url).toContain('/v1/messages');

    // claude-3-5-sonnet-20240620 was retired on 2025-10-28 and now answers 404 not_found_error
    expect(requests[0].body.model).toBe('claude-sonnet-5-5');
    expect(Object.keys(requests[0].headers).map((header) => header.toLowerCase())).not.toContain('anthropic-beta');
  });

  it('sends no sampling parameter, because the model answers 400 to temperature, top_p or top_k', async () => {
    const requests = stubAnthropicApi();

    const result = streamText([{ role: 'user', content: 'hi' }], env);
    await result.toTextStreamResponse().text();

    expect(requests).toHaveLength(1);
    expect(requests[0].body).not.toHaveProperty('temperature');
    expect(requests[0].body).not.toHaveProperty('top_p');
    expect(requests[0].body).not.toHaveProperty('top_k');
  });
});
