import { spawnSync } from 'node:child_process';
import { expect, test } from 'vitest';

const checkout = '/repo';
const worktree = '/repo/.claude/worktrees/agent';

function runHook(cwd: string, command: string) {
  const toolInput = { command };
  const hookInput = { cwd, tool_input: toolInput };
  const input = JSON.stringify(hookInput);
  const args = ['.claude/hooks/block-npm-install-in-worktree.js'];
  return spawnSync('node', args, { input, encoding: 'utf8' });
}

test.each([
  [worktree, 'npm ci'],
  [worktree, 'npm install'],
  [worktree, 'npm add vitest'],
  [worktree, 'npm --no-audit clean-install'],
  [worktree, 'npm test; npm i'],
  [checkout, 'cd .claude/worktrees/agent && npm ci'],
  [checkout, 'cd .claude/worktrees\nnpm ci --prefix agent'],
  [checkout, 'npm --prefix .claude/worktrees/agent install'],
  [checkout, 'npm install --prefix=.claude/worktrees/agent'],
])('refuses an install in a worktree: %s $ %s', (cwd, command) => {
  const result = runHook(cwd, command);

  expect(result.status).toBe(2);
  expect(result.stderr).toContain('node_modules');
});

test.each([
  [checkout, 'npm ci'],
  [checkout, 'npm install'],
  [worktree, 'npm run check'],
  [worktree, 'npm test'],
  [worktree, "git commit -m 'no npm install'"],
  [worktree, 'echo npm ci | cat'],
  [worktree, 'cd ../../.. && npm ci'],
  [worktree, 'npm --prefix /repo install'],
])('lets through: %s $ %s', (cwd, command) => {
  const result = runHook(cwd, command);

  expect(result.status).toBe(0);
});
