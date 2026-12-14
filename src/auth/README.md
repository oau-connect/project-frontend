# Authentication foundation

`AuthProvider` is mounted in `main.jsx` with the backend session adapter. `App.jsx` protects authenticated routes and uses the backend role for dashboard routing.

## State and adapter boundary

`AuthProvider` owns one UI session with four explicit statuses:

- `loading`: restoration or authentication is in progress.
- `authenticated`: a normalized user with an `id` and `student`, `tutor`, or `admin` role is available.
- `unauthenticated`: no usable session exists.
- `temporarily-unavailable`: the session could not be checked due to a non-authentication failure.

The provider accepts the stable backend `sessionAdapter`, which provides:

```js
{
    restore: async ({ signal }) => userOrNull,
    authenticate: async (credentials, { signal }) => user,
    signup: async (credentials, { signal }) => user,
    logout: async ({ signal }) => {},
    updateProfile: async (changes, { signal }) => profile,
}
```

The adapter owns credentials and returns only the normalized user to the provider. It keeps access tokens in memory, and sends credentialed requests so the browser can manage the backend's HttpOnly refresh cookie. Tokens are not exposed through `useAuth()`. `restore` returns `null` for an absent or expired session and throws for a transient failure. Authentication errors are rethrown for the caller to show; network, timeout, rate-limit and server failures also move state to temporarily unavailable.

The provider gives each restore, signup, login and logout operation an `AbortSignal`. Starting a newer operation aborts the older one; an external signal passed to signup or login also cancels it. Cancelling the current authentication settles the UI state as unauthenticated. A superseded or unmounted operation cannot update React state, and its adapter signal is aborted.

The session adapter stores access tokens in memory, binds each refresh to the authenticated user ID, and retries an authenticated request once after a 401 and successful refresh. Refreshes are coalesced within a tab. Web Locks serialize cookie-changing requests across tabs when available; BroadcastChannel sends token-free login/account-change and logout notifications so other tabs can refresh their UI or sign out.

When Web Locks are unavailable, tabs do not automatically restore after an account-change notification, avoiding competing refresh rotations; they are locally signed out instead. If BroadcastChannel is unavailable, tabs receive no account-change/logout notification and may retain their current access token until it expires, even when Web Locks are available (locks serialize cookie operations but do not notify tabs). A later refresh that identifies a different account is rejected, but access JWTs already issued by the backend cannot be revoked immediately and remain valid until their 15-minute expiry. Do not rely on client-side synchronization as a replacement for backend authorization.

The adapter uses the confirmed `/auth/signup`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/me`, and `/me/profile` contracts. Session restoration refreshes the access token and then reads `/me`. The PWA service worker does not configure runtime caching for API responses.

Prototype bookings and tutor data are stored under keys containing the authenticated backend user ID. Legacy global browser keys are not read or migrated, and are left untouched. The legacy account helper no longer supplies demo identities or creates guest profiles.

The PWA service worker precaches static assets and has no runtime API caching configuration. The backend's production refresh cookie is cross-site when the frontend and API are deployed on different sites. Although the cookie is configured as `SameSite=None; Secure`, browser third-party-cookie restrictions may still block it. The Vercel same-origin API proxy is not configured; verify cookie behavior in supported browsers or use a same-origin proxy before production.

## Route protection

`RequireAuth` waits for session restoration, hides protected content during restoration failures, redirects unauthenticated users to `/login` with the original React Router location in `state.from`, and routes users with the wrong role to their own home. Login preserves only internal role-compatible destinations.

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

Client-side role checks improve navigation but never replace backend authorization.

Node tests cover payload/error helpers, reducer and route decisions, user-scoped browser storage, operation cancellation, account switching, stale adapter writes, credentialed requests, refresh recovery and refresh coordination using mocked APIs. They do not prove real browser cookie behavior or immediate cross-tab revocation of already-issued access JWTs.
