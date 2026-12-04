import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';

test('flags every fixed value and !important at its line but passes tokens, 0 and keywords', () => {
  const directoryPrefix = join(tmpdir(), 'lint-design-values-');
  const directory = mkdtempSync(directoryPrefix);
  const component = join(directory, 'Sample.svelte');
  const lines = [
    '<p>gap: 1rem</p>',
    '<style>',
    '  p {',
    '    gap: var(--space-2);',
    '    margin: calc(-1 * var(--space-4)) auto 0;',
    '    font-size: 1.1rem;',
    '    color: red !important;',
    '  }',
    '  .a { padding: 4px; }',
    '  .b {',
    '    margin:',
    '      1rem 2rem;',
    '    gap: 1rem; border-radius: 2px;',
    '  }',
    '</style>',
  ];
  const content = lines.join('\n');
  writeFileSync(component, content);
  const files = [component];

  const result = spawnSync('scripts/lint-design-values.sh', files, { encoding: 'utf8' });

  const expectedLines = [
    `${component}:6: font-size: 1.1rem`,
    `${component}:7: color: red !important`,
    `${component}:9: padding: 4px`,
    `${component}:11: margin: 1rem 2rem`,
    `${component}:13: gap: 1rem`,
    `${component}:13: border-radius: 2px`,
    '',
  ];
  const expected = expectedLines.join('\n');
  expect(result.status).toBe(1);
  expect(result.stdout).toBe(expected);
});
