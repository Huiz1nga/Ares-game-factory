# Reference advisor adapter

Server-only ESM adapter for a deliberately user-triggered model suggestion. It has no route or frontend integration: the caller must call `suggest()` only after the author clicks and must pass both `enabled: true` and `authorInitiated: true`.

```js
import { available, suggest } from './production/advisor/index.mjs'

if (available() && authorClicked) {
  const advice = await suggest({ text, profiles }, { enabled: true, authorInitiated: true })
  // { ids: [gameplayId, artId, feelId], reason, gaps }
}
```

Set `ZAOCHANG_OPENAI_KEY` and `ZAOCHANG_OPENAI_MODEL` only in the server process environment. Neither is returned, logged, embedded in requests to the browser, or needed by tests. The default client uses `POST /v1/responses`, `store: false`, and strict JSON Schema output; callers may inject a `{ responses: { create(body, { signal }) } }` mock client for tests.

Inputs are bounded, profile engines are limited to `drive`, `jump`, `fly`, or `null`, and returned ids must be distinct, supplied profile ids. The first id must name a profile with an engine and nonempty `play` field.

Run the isolated tests with:

```powershell
node --test production/advisor/tests/index.test.mjs
```
