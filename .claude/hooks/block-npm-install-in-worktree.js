import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// npm's documented aliases of install, ci, install-test and install-ci-test.
const installCommands = new Set([
  'install', 'add', 'i', 'in', 'ins', 'inst', 'insta', 'instal', 'isnt', 'isnta', 'isntal', 'isntall',
  'ci', 'clean-install', 'ic', 'install-clean', 'isntall-clean',
  'install-test', 'it',
  'install-ci-test', 'cit', 'clean-install-test', 'sit',
]);

function parseNpm(args, directory) {
  let subcommand;
  let target = directory;
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--prefix') {
      index++;
      target = resolve(directory, args[index]);
    } else if (arg.startsWith('--prefix=')) {
      const prefix = arg.slice('--prefix='.length);
      target = resolve(directory, prefix);
    } else if (!arg.startsWith('-') && subcommand === undefined) {
      subcommand = arg;
    }
  }
  return { subcommand, target };
}

const input = readFileSync(0, 'utf8');
const { cwd, tool_input: { command } } = JSON.parse(input);
const segments = command.split(/&&|\|\||[;|\n]/);

let directory = cwd;
for (const segment of segments) {
  const words = segment.trim().split(/\s+/).map((word) => word.replace(/^['"]|['"]$/g, ''));
  const [program, ...args] = words;
  if (program === 'cd' && args[0]) {
    directory = resolve(directory, args[0]);
  }
  if (program !== 'npm') continue;

  const { subcommand, target } = parseNpm(args, directory);
  if (installCommands.has(subcommand) && target.includes('/.claude/worktrees/')) {
    console.error(
      "Refused: this worktree's node_modules is a link to the main checkout's node_modules, "
        + 'so an install here would rewrite or empty it for every checkout. '
        + 'No install is needed here; the dependencies are already in place.',
    );
    process.exit(2);
  }
}
