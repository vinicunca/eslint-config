import type { OptionsComponentExts, OptionsFiles, OptionsMarkdown, TypedFlatConfigItem } from '../types';

import { mergeProcessors, processorPassThrough } from 'eslint-merge-processors';
import { OFF } from '../flags';
import { GLOB_MARKDOWN, GLOB_MARKDOWN_CODE, GLOB_MARKDOWN_IN_MARKDOWN } from '../globs';
import { interopDefault } from '../utils';

export function createMarkdownCodeBlocksConfig(options: {
  files: Array<string>;
  name: string;
  overrides?: TypedFlatConfigItem['rules'];
}): TypedFlatConfigItem {
  const {
    files,
    name,
    overrides = {},
  } = options;

  return {
    files,
    languageOptions: {
      parserOptions: {
        ecmaFeatures: {
          impliedStrict: true,
        },
      },
    },
    name,
    rules: {
      'antfu/no-top-level-await': OFF,

      'e18e/prefer-static-regex': OFF,

      'no-alert': OFF,
      'no-console': OFF,
      'no-labels': OFF,
      'no-lone-blocks': OFF,
      'no-restricted-syntax': OFF,
      'no-undef': OFF,
      'no-unused-expressions': OFF,
      'no-unused-labels': OFF,

      'no-unused-vars': OFF,

      'node/prefer-global/process': OFF,

      'style/comma-dangle': OFF,
      'style/eol-last': OFF,
      'style/padding-line-between-statements': OFF,

      'ts/consistent-type-imports': OFF,
      'ts/explicit-function-return-type': OFF,
      'ts/no-namespace': OFF,
      'ts/no-redeclare': OFF,
      'ts/no-require-imports': OFF,
      'ts/no-unused-expressions': OFF,
      'ts/no-unused-vars': OFF,
      'ts/no-use-before-define': OFF,

      'unicode-bom': OFF,
      'unused-imports/no-unused-imports': OFF,
      'unused-imports/no-unused-vars': OFF,

      ...overrides,
    },
  };
}

export async function markdown(
  options: OptionsFiles & OptionsComponentExts & OptionsMarkdown = {},
): Promise<Array<TypedFlatConfigItem>> {
  const {
    componentExts = [],
    files = [GLOB_MARKDOWN],
    gfm = true,
    overrides = {},
    overridesMarkdown = {},
  } = options;

  const markdown = await interopDefault(import('@eslint/markdown'));

  return [
    {
      name: 'vinicunca/markdown/setup',
      plugins: {
        markdown,
      },
    },
    {
      files,
      ignores: [GLOB_MARKDOWN_IN_MARKDOWN],
      name: 'vinicunca/markdown/processor',
      /**
       * `eslint-plugin-markdown` only creates virtual files for code blocks,
       * but not the markdown file itself. We use `eslint-merge-processors` to
       * add a pass-through processor for the markdown file itself.
       */
      processor: mergeProcessors([
        markdown.processors!.markdown,
        processorPassThrough,
      ]),
    },
    {
      files,
      language: gfm ? 'markdown/gfm' : 'markdown/commonmark',
      name: 'vinicunca/markdown/parser',
    },
    {
      files,
      name: 'vinicunca/markdown/rules',
      rules: {
        ...markdown.configs.recommended.at(0)?.rules,
        'markdown/fenced-code-language': OFF,
        /** https://github.com/eslint/markdown/issues/294 */
        'markdown/no-missing-label-refs': OFF,
        ...gfm
          ? {
              'markdown/table-column-count': 'error',
            }
          : {},
        ...overridesMarkdown,
      },
    },
    {
      files,
      name: 'vinicunca/markdown/disables/markdown',
      rules: {
        // Disable rules do not work with markdown sourcecode.
        'command/command': OFF,
        'no-irregular-whitespace': OFF,
        'perfectionist/sort-exports': OFF,
        'perfectionist/sort-imports': OFF,
        'regexp/no-legacy-features': OFF,
        'regexp/no-missing-g-flag': OFF,
        'regexp/no-useless-dollar-replacements': OFF,
        'regexp/no-useless-flag': OFF,
        'style/indent': OFF,
        'style/spaced-comment': OFF,
      },
    },
    createMarkdownCodeBlocksConfig({
      files: [
        GLOB_MARKDOWN_CODE,
        ...componentExts.map((ext) => `${GLOB_MARKDOWN}/**/*.${ext}`),
      ],
      name: 'vinicunca/markdown/disables/code',
      overrides,
    }),
  ];
}
