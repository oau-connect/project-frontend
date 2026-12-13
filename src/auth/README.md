# Authentication foundation

This is an unmounted foundation only. `AuthProvider` is not added to `main.jsx`, `RequireAuth` is not activated in `App.jsx`, and the existing `account.js` flows are unchanged. This avoids starting a second authentication system while the backend contract is still being decided.

## State and adapter boundary

`AuthProvider` owns one UI session with four explicit statuses:

- `loading`: restoration or authentication is in progress.
- `authenticated`: a normalized user with an `id` and `student`, `tutor`, or `admin` role is available.
- `unauthenticated`: no usable session exists.
- `temporarily-unavailable`: the session could not be checked due to a non-authentication failure.

The provider accepts an optional `sessionAdapter`. No adapter is implemented here and no backend endpoint is called. When one is added after the backend contract is confirmed, it should provide:

```js
{
    restore: async ({ signal }) => userOrNull,
    authenticate: async (credentials, { signal }) => user,
    logout: async ({ signal }) => {},
}
```

The adapter owns credentials and returns only the normalized user to the provider. It may keep an access token in memory or use a backend-managed refresh cookie; credentials are not exposed through `useAuth()`. `restore` should return `null` for an absent or expired session and throw for a transient failure. `authenticate` errors are rethrown for the caller to show; network, timeout, rate-limit and server failures also move state to temporarily unavailable. The adapter object should have a stable identity so provider restoration is not restarted on every render.

The provider gives each restore, authentication and logout operation an `AbortSignal`. Starting a newer operation aborts the older one; an external signal passed to `authenticate(credentials, { signal })` also cancels it. Cancelling the current authentication settles the UI state as unauthenticated. A superseded or unmounted operation cannot update React state, and its adapter signal is aborted.

Abort signals are cooperative: they do not undo a credential write that has already occurred, nor can the provider guarantee that an adapter which ignores cancellation will not write stale credentials later. The eventual adapter must honor the signal and prevent stale writes before committing credential changes (including logout), for example by serializing credential mutations or checking its own operation generation at commit time. This is required in addition to the provider's protection against stale React state updates.

The current backend supports Bearer JWTs but does not expose refresh or logout routes. This foundation therefore does not persist credentials in browser storage, call `/login`, `/me`, or any other endpoint, or claim that a session can survive reloads.

## Protecting routes later

Wrap a route element with `RequireAuth`. `allowedRoles` is optional; when supplied, it restricts access to those roles. While loading, the component renders an accessible status. When temporarily unavailable, it offers a retry. Unauthenticated users are redirected to `/login` with the original React Router location in `state.from`; the login flow can return there after a successful sign-in. Authenticated users with the wrong role receive an access-denied state rather than a redirect loop.

```jsx
<Route
    path="/tutor/dashboard"
    element={
        <RequireAuth allowedRoles={['tutor']}>
            <TutorDashboard />
        </RequireAuth>
    }
/>
```

This example documents future use only; route guards are not activated in this phase. Client-side role checks improve navigation but never replace backend authorization.

## Persistence decision

Do not put JWTs in `localStorage` or `sessionStorage` by default; both are readable by same-origin JavaScript and therefore exposed to XSS. In-memory tokens avoid persistence but require a new login after a full reload unless the backend adds a restoration mechanism. HttpOnly, Secure cookies can support persistent sessions without exposing the cookie to JavaScript, but require backend cookie/refresh/revocation support, credentialed requests and CSRF protections. Decide this with the backend developer before adding a session adapter.

`auth-state.js` and `auth-operations.js` contain pure state and operation helpers. Their Node tests cover reducer transitions, cancellation, stale-operation invalidation and role decisions without rendering React or contacting a backend. They do not test React effect/unmount behavior or adapter credential writes.
