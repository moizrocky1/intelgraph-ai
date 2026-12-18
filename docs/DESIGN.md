# Design brief

One person on a laptop checks an article or explores a market question. The riskiest assumption is that keeping evidence next to each decision helps readers catch misleading uses of a real number. Secondary assumption: someone who corrects a draft will revisit the source after publication. The smallest useful test is one survey example and one market revision.

Before testing, commit to 4 of 5 first-time editors identifying scope and correcting the daily-use error with the original citation in under two minutes without hints. Ask 5 analysts to distinguish purchasing from adoption. At least 4 should decline a paid-demand estimate and name the missing evidence. Compare median time and incorrect approvals with a counterbalanced manual review. Record observations with consent, no drafts. If fewer pass, test visible evidence inline before adding features. No user study has run.

## System envelope

Single-user local deployment. Budget 20 reports per day, up to 100 KB of normalized results per typical saved report including source passages, roughly 730 MB per year before cleanup. At 3 calls per report this is 0.0007 requests/s on average with interactive bursts. Target warm navigation under 200 ms, bounded web waits, immediate model-free review of saved material. No hosted uptime commitment. Keep data in the browser, secrets at the loopback server. UI -> application -> domain. An HTTP adapter handles live input and a repository persists reports. Short bounded tasks use concurrency limits, no separate service per step.

## Implementation and operational choices

- The composition roots are src/main.tsx and server/main.ts. Domain objects and pure checks depend only on TypeScript and standard language features. Application functions accept data, search and interpretation ports. The browser creates an IndexedDB repository and the server injects search and model functions. Replace the storage adapter for a different database.
- POST /api/research takes a RequestData JSON value and returns Analysis. POST /api/read accepts a JSON object containing url and extracts a public HTTPS page or PDF bytes. GET /api/status reports model and provider availability. GET /api/health exposes process liveness and active work. The server limits request bodies, requires same-origin browser requests, checks the destination on each article redirect, limits article bytes and pins an IPv4 public address. It does not run page scripts.
- The server allows four active operations before returning 429. Source requests and local inference have deadlines. The app scans the saved list for due watches, one eligible report at a time. Stopping the server drops outstanding work. The next scan reconsiders due reports. No durable worker queue. The search cache is bounded to 60 queries, with five-minute reuse. It is per-process and drops at restart.
- Local storage can be evicted. Monitor storage before keeping large reports. First scale by indexing saved metadata and loading only active full reports. Move to PostgreSQL with per-user isolation, indexed owner and date, separate passage blobs, then read replicas only when measured load justifies it. Consider sharding on owner only after vertical scaling and query tuning fail.
- Local service target is availability during an active session. An offline search provider can reduce evidence quality. No hosted availability SLA. For a hosted pilot, gate access by user, hold requests under per-account quotas and add an egress proxy. Monitor health every minute and alert after three failures. Aggregate request duration and status logs without drafts. Investigate a 5xx rate above 2% over 10 minutes and model timeout rates above 10%. Hosted release plan uses a small canary followed by gradual rollout and rollback on these thresholds or citation regression. None of that production infrastructure is provisioned.
- Ship the local build with npm ci, test, evaluate, build and a fresh browser smoke test. Retain the last working build and lockfile for rollback. Docker definitions are provided. Docker was unavailable on the development machine.

## Experiment log

- Pending human validation. Usability thresholds above remain untested. Browser automation is functional coverage only.
- Technical finding. A multi-section source dropped sibling articles during extraction. The importer now retains siblings and avoids duplicate nested sections. The automated regression fixture covers both.
