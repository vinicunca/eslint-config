import type { OptionsComponentExts, OptionsFiles, OptionsOverrides, TypedFlatConfigItem } from '../types';

import { OFF } from '../flags';
import { GLOB_MDX, GLOB_SRC } from '../globs';
import { ensurePackages, interopDefault } from '../utils';
import { createMarkdownCodeBlocksConfig } from './markdown';

export async function mdx(
  options: OptionsFiles & OptionsComponentExts & OptionsOverrides = {},
): Promise<Array<TypedFlatConfigItem>> {
  const {
    componentExts = [],
    files = [GLOB_MDX],
    overrides = {},
  } = options;

  await ensurePackages([
    'eslint-plugin-mdx',
  ]);

  const pluginMdx = await interopDefault(import('eslint-plugin-mdx'));

  return [
    {
      name: 'vinicunca/mdx/setup',
      plugins: {
        mdx: pluginMdx,
      },
    },
    {
      files,
      languageOptions: {
        ...pluginMdx.configs.flat.languageOptions,
        parserOptions: {
          ecmaFeatures: {
            jsx: true,
          },
        },
      },
      name: 'vinicunca/mdx/rules',
      processor: pluginMdx.createRemarkProcessor({
        lintCodeBlocks: true,
      }),
      rules: {
        'mdx/remark': 'warn',
        'no-unused-expressions': 'error',
        // Appending `;` after a JSX block (`</Foo>;`) produces invalid MDX.
        'style/semi': OFF,
        ...overrides,
      },
    },
    createMarkdownCodeBlocksConfig({
      files: [
        ...files.map((file) => `${file}/${GLOB_SRC}`),
        ...files.flatMap((file) => componentExts.map((ext) => `${file}/**/*.${ext}`)),
      ],
      name: 'vinicunca/mdx/disables/code',
    }),
  ];
}
