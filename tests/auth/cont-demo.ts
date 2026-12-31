// tests/auth/cont-demo.ts
// The Task Tracker v1.3 demo account (shown on the login page itself).
// In a real project the values come ONLY from environment variables / secrets.
export const DEMO_ACCOUNT = {
  email: process.env.TT_USER ?? 'qa@qualiadept.eu',
  password: process.env.TT_PASS ?? 'Playwright2026!',
};
