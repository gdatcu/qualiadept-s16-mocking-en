import fs from 'node:fs';
import { test as teardown } from '@playwright/test';
import { USER_FILE } from './fisiere';

teardown('delete the saved session after all tests', async () => {
  fs.rmSync(USER_FILE, { force: true });
});
