// tests/auth/fisiere.ts
// Where we save the sessions. The playwright/.auth/ folder is in .gitignore.
export const USER_FILE = 'playwright/.auth/user.json';
export const GLOBAL_FILE = 'playwright/.auth/global.json';
export const SAUCE_STANDARD_FILE = 'playwright/.auth/saucedemo-standard.json';
export const SAUCE_PROBLEM_FILE = 'playwright/.auth/saucedemo-problem.json';

// The empty state: no cookies, no localStorage (visitor)
export const EMPTY_STATE = { cookies: [], origins: [] };
