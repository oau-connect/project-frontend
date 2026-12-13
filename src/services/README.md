# Frontend API client

The shared client in `api.js` uses native `fetch` and resolves relative paths against `VITE_API_BASE_URL`. The local development value is shown in the repository-root `.env.example`; copy it to a local env file when running Vite and set the URL for the backend environment you are using. Local env files are ignored by Git.

The client expects the backend JSON envelope `{ "success": true, "data": ... }` and returns the `data` value. Backend error envelopes `{ "success": false, "error": { "code": "...", "message": "..." } }` become `ApiError` instances. `ApiError.kind` is `http`, `network`, or `invalid-response`; HTTP errors also expose `status` and backend `code`. The current backend returns a general validation message and code, not field-level validation details.

```js
import { api, ApiError } from './api.js'

const controller = new AbortController()

try {
    const health = await api.get('/health', { signal: controller.signal })

    const login = await api.post('/auth/login', {
        body: { email: 'student@example.com', password: 'example-password' },
    })

    const profile = await api.get('/me', {
        token: login.token,
        signal: controller.signal,
    })
} catch (error) {
    if (error.name === 'AbortError') {
        // The caller cancelled this request.
    } else if (error instanceof ApiError && error.kind === 'http') {
        // Show the backend message; use error.code for known cases such as
        // VALIDATION_ERROR, UNAUTHORIZED, or FORBIDDEN.
    } else if (error instanceof ApiError) {
        // Show a network or invalid-response message.
    } else {
        throw error
    }
}
```

`api.get`, `api.post`, `api.patch`, and `api.delete` accept `{ token, signal, headers }`; include `body` for JSON request bodies. The token is sent only as `Authorization: Bearer <token>` when supplied. Requests and errors are never logged by the client. A `204 No Content` response resolves to `undefined`.
