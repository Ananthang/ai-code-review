# Optional usage counts

Tracking is **off by default**. There is no built-in collector URL and no automatic enrollment.
When both inputs below are set, an authorized run that reaches a primary AI review request sends
one count event. Thread questions count too. Fallback requests do not add another event. Preflight,
skipped events and runs with no provider request do not send an event.

```yaml
usage-tracking: 'true'
usage-tracking-url: 'https://YOUR-TRUSTED-COLLECTOR/count'
```

The entire application payload is:

```json
{"schema":1,"event":"review_run"}
```

No repository names, URLs, IDs, usernames, PR numbers, run IDs, models, source code, prompts,
findings, secrets or persistent installation identifiers are sent. The HTTPS server necessarily
sees the runner's IP address and normal connection metadata. Its operator must disclose and
minimize any proxy/hosting logs. This feature is independent of data sent to the selected AI provider.

Only HTTPS endpoints without credentials, queries or fragments are accepted. Requests do not
follow redirects, include GitHub/API credentials, or retry. They time out after two seconds;
failures do not fail reviews. Remove the inputs or set `usage-tracking: 'false'` to stop future counts.

## What the numbers mean

This measures approximate opted-in **review attempts**, not successful reviews, people, unique
repositories, all installations, or README visitors. Re-runs count again. Opt-outs/network failures
undercount; a public endpoint can be spammed. There is no reliable deduplication without identifiers.
Do not label this number “users” or “installed repositories”. It is not a billing metric.

For visitors, maintainers can use GitHub **Insights → Traffic**, which shows the last 14 days.
See [GitHub traffic documentation](https://docs.github.com/en/repositories/viewing-activity-and-data-for-your-repository/viewing-traffic-to-a-repository).
No visitor-tracking pixel has been added to this README.

## Maintainer: run the sample collector

`examples/usage-counter/server.mjs` is a separate Node 24 service, not part of Action execution.
Start it with `node examples/usage-counter/server.mjs`. It binds to localhost:8080; put a trusted
HTTPS reverse proxy in front of it. `PORT` changes its local port and `COUNTER_DB` sets a persistent
SQLite file path. Mount persistent storage, back it up, and run one service instance per database.
POST /count accepts only the exact fixed event above. GET /count returns an aggregate review_runs
number. Only a single counter is stored; the service does not log request data or retain events.
Delete the database while the service is stopped to reset the total.

Before inviting opt-ins: deploy it, test persistence/restarts, disable access/body logs in your
proxy and hosting service, disclose any unavoidable retention, restrict body sizes and add edge
rate/volume limits appropriate for your service. Count integrity is deliberately approximate;
authenticated unique-installation tracking is outside this design. Do not publish a fabricated
counter badge. No collector has been deployed by this change; users must choose a real trusted URL.
