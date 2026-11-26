import { afterEach, expect, it, vi } from 'vitest';
import { reportUsage, USAGE_PAYLOAD } from '../src/usage.js';
afterEach(() => vi.unstubAllGlobals());
it('does not send without explicit consent and an endpoint', async () => {
  const request = vi.fn(); vi.stubGlobal('fetch', request);
  await reportUsage('false', 'https://counter.example/count');
  await reportUsage('true', '');
  await reportUsage('yes', 'https://counter.example/count');
  expect(request).not.toHaveBeenCalled();
});
it.each(['http://counter.example', 'https://user:secret@counter.example', 'https://counter.example/?secret=x', 'https://counter.example/#x'])('rejects unsafe URL %s', async url => {
  const request = vi.fn(); vi.stubGlobal('fetch', request);
  expect(await reportUsage('true', url)).toBe(false);
  expect(request).not.toHaveBeenCalled();
});
it('sends only a fixed count event, without credentials or redirects', async () => {
  const request = vi.fn().mockResolvedValue(new Response(null, { status: 204 })); vi.stubGlobal('fetch', request);
  expect(await reportUsage('true', 'https://counter.example/count')).toBe(true);
  expect(request).toHaveBeenCalledExactlyOnceWith('https://counter.example/count', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: USAGE_PAYLOAD,
    redirect: 'error', signal: expect.any(AbortSignal),
  });
});
it('ignores collector failure without retrying', async () => {
  const request = vi.fn().mockRejectedValue(new Error('secret')); vi.stubGlobal('fetch', request);
  expect(await reportUsage('true', 'https://counter.example/count')).toBe(false);
  expect(request).toHaveBeenCalledTimes(1);
});
