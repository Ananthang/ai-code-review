// Deliberately no repository, user, run, provider, model, source or persistent ID.
export const USAGE_PAYLOAD = '{"schema":1,"event":"review_run"}';

export async function reportUsage(enabled: string, endpoint: string): Promise<boolean> {
  if (enabled.trim().toLowerCase() !== 'true' || !endpoint) return false;
  try {
    const url = new URL(endpoint);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return false;
    const response = await fetch(url.href, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: USAGE_PAYLOAD,
      redirect: 'error', signal: AbortSignal.timeout(2000),
    });
    await response.body?.cancel();
    return response.ok;
  } catch { return false; } // Optional counting must never fail a review or log endpoint details.
}
