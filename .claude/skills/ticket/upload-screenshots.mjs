// Puts screenshots on the branch "pr-assets", which holds only images, and prints a Markdown line
// for each one. It never switches branches or touches the files in this folder.
//
//   node .claude/skills/ticket/upload-screenshots.mjs 3 evidence/TASK-3/phone.png evidence/TASK-3/pc.png
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

const BRANCH = 'pr-assets';
const PNG_START = '89504e470d0a1a0a';

const [ticket, ...files] = process.argv.slice(2);
if (!/^\d+$/.test(ticket ?? '') || files.length === 0) {
  throw new Error('Usage: upload-screenshots.mjs <ticket number> <image.png> ...');
}
for (const file of files) {
  if (!existsSync(file)) throw new Error(`No such file: ${file}`);
  if (readFileSync(file).subarray(0, 8).toString('hex') !== PNG_START) {
    throw new Error(`Not a PNG image: ${file}`);
  }
}

const temp = mkdtempSync(join(tmpdir(), 'pr-assets-'));
const env = { ...process.env, GIT_INDEX_FILE: join(temp, 'index') };
const git = (...args) => execFileSync('git', args, { env, encoding: 'utf8' }).trim();

try {
  const repo = git('remote', 'get-url', 'origin').replace(/\.git$/, '');
  if (!repo.startsWith('https://github.com/')) throw new Error(`Not a GitHub address: ${repo}`);

  let parent = '';
  if (git('ls-remote', '--heads', 'origin', BRANCH)) {
    git('fetch', '--quiet', 'origin', BRANCH);
    parent = git('rev-parse', 'FETCH_HEAD');
    git('read-tree', parent);
  }

  const lines = files.map((file) => {
    // --no-filters: the image goes in byte for byte. The hash in the name means that a changed
    // image gets a new address, so nobody sees an old one from a cache.
    const blob = git('hash-object', '-w', '--no-filters', file);
    const name = basename(file, '.png').replace(/[^\w-]+/g, '-');
    const path = `task-${ticket}/${name}-${blob.slice(0, 8)}.png`;
    git('update-index', '--add', '--cacheinfo', `100644,${blob},${path}`);
    return `![${name}](${repo}/blob/${BRANCH}/${path}?raw=true)`;
  });

  const tree = git('write-tree');
  if (!parent || tree !== git('rev-parse', `${parent}^{tree}`)) {
    const message = `chore(tooling): add screenshots\n\nRefs: TASK-${ticket}`;
    const commit = git('commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', message);
    git('push', '--quiet', 'origin', `${commit}:refs/heads/${BRANCH}`);
  }
  console.log(lines.join('\n'));
} finally {
  rmSync(temp, { recursive: true, force: true });
}
