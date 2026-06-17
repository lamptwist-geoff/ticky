// When no Clerk publishable key is configured we run in "dev mode": Clerk is
// skipped entirely and the app talks to a backend that has DEV_AUTH_BYPASS=True.
// Set VITE_CLERK_PUBLISHABLE_KEY (e.g. in production) to enable real auth.
export const DEV_NO_AUTH = !import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
