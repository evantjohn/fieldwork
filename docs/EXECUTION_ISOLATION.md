# Execution boundary

Python and SQL share a fresh opaque-origin transport and cancellation lifecycle.
See the [verification summary](../audit/VERIFICATION_RESULTS.md) for dated results
and [known limitations](KNOWN_LIMITATIONS.md) for outstanding acceptance.

## Boundary and protocol

`runner.js` creates a fresh `srcdoc` frame with `sandbox="allow-scripts"`, omitting
`allow-same-origin`. Its blob worker therefore has an opaque origin and cannot
use the application/progress storage identity. It receives only source, authored
fixtures/checks, requested packages and trace options. It never receives progress,
notes, backup files or credentials. Both interpreters and SQL databases are fresh
on each attempt; workers are not pooled after learner code has run.

The bootstrap is `dist/sandbox-bridge.js`, loaded into the frame with the frame's
nonce. The parent origin arrives as a `data-parent-origin` attribute on that script
tag, and the bridge never starts without a plain `http(s)` origin there. It
accepts a MessageChannel only from the actual parent WindowProxy,
with the expected parent origin and a valid handshake. Its listener is removed
after initialization. The `*` target for this one transfer is necessary because
the recipient has an opaque origin; the port goes to that specific frame window.
Application window messages are not accepted as execution results.

Every worker status, error and result must carry the current positive run ID.
The bridge wraps worker data in a `worker-message` envelope; bridge-owned Stop
acknowledgements occupy a different protocol branch. A learner cannot spoof a
control acknowledgement by posting a worker object with the same type. The
parent validates the envelope, current identity, payload shape and bounds before
rendering. It ignores closed-run callbacks, queued stale results and unsolicited
window messages. The transport is for self-directed feedback: Python with `js`
access can still fabricate its own assessment result, so this is not tamper-proof
grading.

Stop immediately closes result delivery, aborts pending source loading, and asks
the live frame bridge to call `worker.terminate()`. After acknowledgement it
closes the port and removes the frame; a 250 ms fallback bounds frame cleanup.
Firefox exposed a worker-close timing difference when relying only on frame
removal, so termination is now explicit. WebKit exposed a blob-loading race when
a tiny worker URL was revoked immediately; the URL is now revoked after its first
message, on worker failure, or during Stop. Navigation and skipping use the same
cancellation path. Browser tests wait for actual worker closure, not just a
missing iframe element.

## CSP, CORS and caching

Two policies apply to learner code, and something is allowed only if both allow it.

**The site's header policy.** `dist/_headers` sends this policy with every page and file:

```
default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline';
img-src 'self'; font-src 'self'; connect-src 'self'; worker-src blob:; object-src 'none';
base-uri 'none'; form-action 'none'; frame-ancestors 'none'
```

A `srcdoc` frame inherits its parent's policy, and a blob worker inherits its
creator's, so this policy also governs the sandbox frame and its worker.
`'wasm-unsafe-eval'` lets Pyodide and SQLite compile WebAssembly; JavaScript
`eval` and inline scripts stay blocked everywhere, including for learner code.
`'unsafe-inline'` styles remain because the Licences and privacy pages have
`<style>` blocks and two interface elements set a `style` attribute.

**The sandbox's own policy.** A nonce-bearing policy is placed in the frame's
`<meta>` element before the bridge loads. It denies resources by default, permits
blob workers, and permits scripts and connections only beneath the selected local
runtime URL: `runtime/` for Pyodide, `runtime/sqlite-3.54.1/` for SQL. It allows
`'wasm-unsafe-eval'` but not JavaScript `eval`. Child frames, images, forms,
styles and arbitrary external scripts are denied there. Because its `connect-src`
is narrower than the site's, learner code can't fetch other files from the site.

`tests/browser-csp.mjs` checks the served header, that normal use and Python,
pandas and SQL runs cause no violations, and which policies each context reports
when it blocks something: the page reports only the header policy; the frame and
the worker report both. `scripts/verify_host.py` fails a host that serves a missing
or weaker policy.

`dist/_headers` explicitly detaches app CORS and then supplies anonymous CORS
access to runtime assets, nosniff,
referrer/feature restrictions and a cache rule for the immutable, versioned SQLite
path. No progress is served under a runtime path. Do not put personalised files,
redirect endpoints or user uploads there. Pyodide's unversioned directory has no
new immutable-cache promise; changing that policy needs versioned paths and
slow-network evidence first. Runtime requests, including query strings, can still
appear in hosting logs. This is restricted network access, not zero requests.

Deploy `dist` at the host root. Use `python3 scripts/serve.py` locally: it applies
the shipped header rules. A plain static server without runtime CORS cannot load
the opaque worker. Browser QA inspects the real frame CSP and served headers and
attempts prohibited requests. Confirm redirects, CORS, CSP and cache behaviour
again on the chosen production host; local results do not certify that host.

## Loading, limits and remaining risks

Loading has a 120-second limit and execution an eight-second limit. Pandas package
and module preparation happen during loading, before the learner execution clock
starts. This prevents correct pandas exercises exhausting the execution budget
in slower engines. Status messages cannot reset the execution timer. Stop remains
available during loading and execution. Performance is measured separately for
fresh browser contexts and repeated fresh interpreters; see
`audit/startup-performance.json` and `STARTUP_PERFORMANCE.md`.

The shared protocol caps output at 12,000 characters, errors at 5,000, checks at
100, and tracing at 120 events with bounded variables. It rejects malformed
messages and handles hostile structured-clone values without calling arbitrary
object string conversions. SQL has additional VM, memory and row/cell bounds;
see `SQL_RUNTIME_AUDIT.md`.

There is no universal browser memory quota: structured cloning may allocate a
large message before the receiver can reject/truncate it. Browser vulnerabilities
and resource exhaustion remain outside these guarantees. Actual Safari, real
slower/mobile devices, throttled networks and the production host remain release
work. No paid execution service, visitor login or credential is required.

Platform references:

- [HTML iframe sandbox](https://html.spec.whatwg.org/dev/iframe-embed-object.html)
- [Worker CSP inheritance](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy)
- [connect-src](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/connect-src)

## Repeating QA

Optional Playwright 1.56.1 is development-only. Run `npm run test:browser` for the
selected engine, or `node tests/browser-matrix.mjs` for the matrix. An installed
Chrome is the default single-browser target; set `FIELDWORK_BROWSER` to
`chromium`, `firefox` or `webkit` for the pinned test engines. Optional
`FIELDWORK_PLAYWRIGHT_MODULE`, `FIELDWORK_BROWSER_PATH`, `FIELDWORK_QA_URL`, and
`FIELDWORK_BROWSER_EXECUTABLES` (a JSON engine-to-executable map for the matrix)
allow separately installed tooling. Tests use fresh profiles and invented data.

