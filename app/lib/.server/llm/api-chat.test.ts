import { afterEach, describe, expect, it, vi } from 'vitest';
import { action } from '~/routes/api.chat';

function anthropicSse(stopReason: 'max_tokens' | 'end_turn', text: string) {
  return [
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
    ['content_block_start', { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }],
    ['content_block_delta', { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } }],
    ['content_block_stop', { type: 'content_block_stop', index: 0 }],
    [
      'message_delta',
      { type: 'message_delta', delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: 5 } },
    ],
    ['message_stop', { type: 'message_stop' }],
  ]
    .map(([event, payload]) => `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`)
    .join('');
}

const env = { ANTHROPIC_API_KEY: 'test-key' } as Env;

describe('api.chat action', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps one assistant message id when a response continues after the token limit', async () => {
    const responses = [anthropicSse('max_tokens', 'First part.'), anthropicSse('end_turn', 'Second part.')];

    let requestCount = 0;

    vi.stubGlobal('fetch', async () => {
      const body = responses[requestCount++];

      return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });
    });

    const response = (await action({
      context: { cloudflare: { env } },
      request: new Request('http://localhost/api/chat', {
        method: 'POST',
        body: JSON.stringify({ messages: [{ id: 'message-1', role: 'user', content: 'hi' }] }),
      }),
    } as any)) as Response;

    const streamText = await response.text();

    expect(requestCount).toBe(2);

    const messageIds = [...streamText.matchAll(/"messageId":"([^"]+)"/g)].map((match) => match[1]);

    /**
     * One start part per segment. The client replaces the assistant message id with each one, and
     * the message parser keeps its parse position per id, so a second id reads the message again.
     */
    expect(messageIds).toHaveLength(2);
    expect(new Set(messageIds).size).toBe(1);
  });
});
