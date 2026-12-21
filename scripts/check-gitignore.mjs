import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

// Absolute path from fixed system directories, so the PATH variable is never searched.
const GIT = ['/usr/bin/git', '/usr/local/bin/git', '/opt/homebrew/bin/git', '/bin/git'].find((p) => existsSync(p));
if (!GIT) {
  console.error('git not found in a fixed system directory');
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
