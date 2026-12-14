import { defineCommand } from 'citty';

import { cliToConfig } from './adapter';
import type { RunCliOptions } from './types';

const flags = {
  client: {
    alias: 'c',
    description: 'HTTP client to generate',
    type: 'string',
  },
  debug: {
    alias: 'd',
    description: 'Enable debug logging',
    type: 'boolean',
  },
  'dry-run': {
    description: 'Skip writing files',
    type: 'boolean',
  },
  file: {
    alias: 'f',
    description: 'Path to config file',
    type: 'string',
  },
  input: {
    alias: 'i',
    description: 'OpenAPI specification(s), comma-separated (path, URL, or string)',
    type: 'string',
    valueHint: 'paths',
  },
  'log-file': {
    default: true,
    negativeDescription: 'Disable log file output',
    type: 'boolean',
  },
  logs: {
    alias: 'l',
    description: 'Logs folder path',
    type: 'string',
  },
  output: {
    alias: 'o',
    description: 'Output folder(s), comma-separated',
    type: 'string',
    valueHint: 'paths',
  },
  plugins: {
    alias: 'p',
    description: 'Plugins to use (comma-separated)',
    type: 'string',
    valueHint: 'names',
  },
  silent: {
    alias: 's',
    description: 'Suppress all output',
    type: 'boolean',
  },
  watch: {
    alias: 'w',
    description: 'Watch for changes (optional interval in ms)',
    type: 'string',
    valueHint: 'ms',
  },
} as const;

const knownArgs = new Set([
  '_',
  ...Object.entries(flags).flatMap(([name, flag]) => [
    name,
    name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()),
    ...('alias' in flag ? [flag.alias] : []),
  ]),
]);

export function createCommand(options: RunCliOptions) {
  return defineCommand({
    args: flags,
    meta: {
      description: options.meta.description,
      name: options.meta.name,
      version:
        process.env.HEYAPI_CODEGEN_ENV === 'development' ? '[DEVELOPMENT]' : options.meta.version,
    },
    async run({ args }) {
      if (args._.length) {
        throw new Error(`Unexpected CLI argument: ${args._[0]}`);
      }
      const unknown = Object.keys(args).find((name) => !knownArgs.has(name));
      if (unknown) {
        throw new Error(`Unknown CLI option: --${unknown}`);
      }
      for (const option of ['client', 'file', 'input', 'logs', 'output'] as const) {
        if (args[option] === '') {
          throw new Error(`Missing argument for --${option}`);
        }
      }

      const config = cliToConfig(args);
      const context = await options.createClient(config);
      const hasActiveWatch = context[0]?.config.input.some((input) => input.watch?.enabled);
      if (!hasActiveWatch) {
        process.exit(context.length ? 0 : 1);
      }
    },
  });
}
