import type { OptionsOverrides, OptionsStylistic, TypedFlatConfigItem } from '../types';
import { ERROR } from '../flags';
import { pluginAntfu, pluginImportLite } from '../plugins';

export async function imports(
  options: OptionsOverrides & OptionsStylistic = {},
): Promise<Array<TypedFlatConfigItem>> {
  const {
    overrides = {},
    stylistic = true,
  } = options;

  return [
    {
      name: 'vinicunca/imports/rules',

      plugins: {
        antfu: pluginAntfu,
        import: pluginImportLite,
      },

      rules: {
        'antfu/import-dedupe': ERROR,
        'antfu/no-import-dist': ERROR,
        'antfu/no-import-node-modules-by-path': ERROR,

        'import/consistent-type-specifier-style': [ERROR, 'top-level'],
        'import/first': ERROR,
        'import/no-duplicates': ERROR,
        'import/no-mutable-exports': ERROR,
        'import/no-named-default': ERROR,

        ...stylistic
          ? {
              'import/newline-after-import': [
                ERROR,
                { count: 1 },
              ],
            }
          : {},

        ...overrides,
      },
    },
  ];
}
