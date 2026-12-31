import type { OptionsFiles, OptionsIsInEditor, OptionsOverrides, TypedFlatConfigItem } from '../types';

import { ERROR, OFF, WARN } from '../flags';
import { GLOB_TESTS } from '../globs';
import { interopDefault } from '../utils';

export async function test(
  options: OptionsFiles & OptionsIsInEditor & OptionsOverrides = {},
): Promise<Array<TypedFlatConfigItem>> {
  const {
    files = GLOB_TESTS,
    isInEditor = false,
    overrides = {},
  } = options;

  const pluginVitest = await interopDefault(import('@vitest/eslint-plugin'));

  return [
    {
      name: 'vinicunca/test/setup',

      plugins: {
        test: pluginVitest,
      },
    },

    {
      files,

      name: 'vinicunca/test/rules',

      rules: {
        'e18e/prefer-static-regex': OFF,

        'sonarjs/no-duplicate-string': OFF,

        'test/consistent-test-it': [
          ERROR,
          { fn: 'it', withinDescribe: 'it' },
        ],
        'test/no-focused-tests': [
          isInEditor ? WARN : ERROR,
          { fixable: false },
        ],
        'test/no-identical-title': ERROR,
        'test/no-import-node-test': ERROR,
        'test/prefer-hooks-in-order': ERROR,
        'test/prefer-lowercase-title': ERROR,

        // Disables
        ...{
          'antfu/no-top-level-await': OFF,
          'no-unused-expressions': OFF,
          'node/prefer-global/process': OFF,
          'ts/explicit-function-return-type': OFF,
        },

        ...overrides,
      },
    },
  ];
}
