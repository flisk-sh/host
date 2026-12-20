import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

// Run git from a fixed directory, never from whatever PATH happens to hold.
const GIT = ['/usr/bin/git', '/usr/local/bin/git', '/opt/homebrew/bin/git'].find(existsSync);
if (!GIT) {
  console.error('git not found in /usr/bin, /usr/local/bin or /opt/homebrew/bin');
  process.exit(1);
}

// Install artifacts, build output, logs and local secrets must never be staged by git add ..
const PATHS = [
  'node_modules/',
  'dist/',
  'npm-debug.log',
  '.env',
  '.dev.vars',
  '.wrangler/',
];
const missing = [];
for (const path of PATHS) {
  try {
    execFileSync(GIT, ['check-ignore', '-q', path], { stdio: 'ignore' });
  } catch {
    missing.push(path);
  }
}
if (missing.length) {
  console.error(`.gitignore does not ignore: ${missing.join(', ')}`);
  process.exitCode = 1;
} else {
  console.log(`.gitignore covers ${PATHS.join(', ')}`);
}
