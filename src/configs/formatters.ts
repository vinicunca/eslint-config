import type { OptionsFormatters, StylisticConfig, TypedFlatConfigItem } from '../types';
import type { VendoredPrettierOptions, VendoredPrettierRuleOptions } from '../vendor/prettier-types';

import { isPackageExists } from 'local-pkg';
import { ERROR, OFF } from '../flags';
import { GLOB_ASTRO, GLOB_ASTRO_TS, GLOB_CSS, GLOB_GRAPHQL, GLOB_HTML, GLOB_LESS, GLOB_MARKDOWN, GLOB_MDX, GLOB_POSTCSS, GLOB_SCSS, GLOB_SVG, GLOB_XML } from '../globs';
import { ensurePackages, interopDefault, isPackageInScope, parserPlain } from '../utils';
import { STYLISTIC_CONFIG_DEFAULTS } from './stylistic';

function mergePrettierOptions(
  options: VendoredPrettierOptions,
  overrides: VendoredPrettierRuleOptions,
): VendoredPrettierRuleOptions {
  return {
    ...options,
    ...overrides,
    plugins: [
      ...(overrides.plugins || []),
      ...(options.plugins || []),
    ],
  };
}

function buildCssConfigs(prettierOptions: VendoredPrettierOptions): Array<TypedFlatConfigItem> {
  return ([
    [
      [GLOB_CSS, GLOB_POSTCSS],
      'css',
      'vinicunca/formatter/css',
    ],
    [
      [GLOB_SCSS],
      'scss',
      'vinicunca/formatter/scss',
    ],
    [
      [GLOB_LESS],
      'less',
      'vinicunca/formatter/less',
    ],
  ] as const).map(([files, parser, name]) => ({
    files: [...files],
    languageOptions: {
      parser: parserPlain,
    },
    name,
    rules: {
      'format/prettier': [
        ERROR,
        mergePrettierOptions(prettierOptions, { parser }),
      ],
    },
  }));
}

function buildXmlLikeConfig(
  prettierOptions: VendoredPrettierOptions,
  prettierXmlOptions: VendoredPrettierOptions,
  files: Array<string>,
  name: string,
): TypedFlatConfigItem {
  return {
    files,
    languageOptions: {
      parser: parserPlain,
    },
    name,
    rules: {
      'format/prettier': [
        ERROR,
        mergePrettierOptions({
          ...prettierXmlOptions,
          ...prettierOptions,
        }, {
          parser: 'xml',
          plugins: [
            '@prettier/plugin-xml',
          ],
        }),
      ],
    },
  };
}

function buildMarkdownConfigs(
  options: OptionsFormatters,
  prettierOptions: VendoredPrettierOptions,
  dprintOptions: Record<string, unknown>,
): Array<TypedFlatConfigItem> {
  const formater = options.markdown === true
    ? 'prettier'
    : options.markdown;

  // eslint-disable-next-line no-nested-ternary
  const GLOB_SLIDEV = !options.slidev
    ? []
    : options.slidev === true
      ? ['**/slides.md']
      : options.slidev.files;

  const configs: Array<TypedFlatConfigItem> = [
    {
      files: [GLOB_MARKDOWN],
      ignores: GLOB_SLIDEV,
      languageOptions: {
        parser: parserPlain,
      },
      name: 'vinicunca/formatter/markdown',
      rules: {
        [`format/${formater}`]: [
          ERROR,
          formater === 'prettier'
            ? mergePrettierOptions(prettierOptions, {
                embeddedLanguageFormatting: OFF,
                parser: 'markdown',
              })
            : {
                ...dprintOptions,
                language: 'markdown',
              },
        ],
      },
    },
  ];

  if (options.slidev) {
    configs.push({
      files: GLOB_SLIDEV,
      languageOptions: {
        parser: parserPlain,
      },
      name: 'vinicunca/formatter/slidev',
      rules: {
        'format/prettier': [
          ERROR,
          mergePrettierOptions(prettierOptions, {
            embeddedLanguageFormatting: OFF,
            parser: 'slidev',
            plugins: [
              'prettier-plugin-slidev',
            ],
          }),
        ],
      },
    });
  }

  if (formater === 'prettier') {
    configs.push({
      files: [GLOB_MDX],
      languageOptions: {
        parser: parserPlain,
      },
      name: 'vinicunca/formatter/mdx',
      rules: {
        'format/prettier': [
          'error',
          mergePrettierOptions(prettierOptions, {
            embeddedLanguageFormatting: 'off',
            parser: 'mdx',
          }),
        ],
      },
    });
  }

  return configs;
}

async function buildAstroConfigs(prettierOptions: VendoredPrettierOptions): Promise<Array<TypedFlatConfigItem>> {
  const pluginStylistic = await interopDefault(import('@stylistic/eslint-plugin'));

  return [
    {
      files: [GLOB_ASTRO],
      languageOptions: {
        parser: parserPlain,
      },
      name: 'vinicunca/formatter/astro',
      rules: {
        'format/prettier': [
          ERROR,
          mergePrettierOptions(prettierOptions, {
            parser: 'astro',
            plugins: [
              'prettier-plugin-astro',
            ],
          }),
        ],
      },
    },
    {
      files: [GLOB_ASTRO, GLOB_ASTRO_TS],
      name: 'vinicunca/formatter/astro/disables',
      rules: {
        'antfu/consistent-chaining': OFF,
        'antfu/consistent-list-newline': OFF,
        'antfu/if-newline': OFF,
        'antfu/reasonable-newline': OFF,
        ...Object.fromEntries(
          Object.keys(pluginStylistic.rules)
            .sort()
            .map((rule) => [`style/${rule}`, OFF]),
        ),
      },
    },
  ];
}

function resolveFormattersOptions(options: OptionsFormatters | true): OptionsFormatters {
  if (options !== true) {
    return options;
  }

  const isPrettierPluginXmlInScope = isPackageInScope('@prettier/plugin-xml');
  return {
    astro: isPackageInScope('prettier-plugin-astro'),
    css: true,
    graphql: true,
    html: true,
    markdown: true,
    slidev: isPackageExists('@slidev/cli'),
    svg: isPrettierPluginXmlInScope,
    xml: isPrettierPluginXmlInScope,
  };
}

function buildHtmlConfig(prettierOptions: VendoredPrettierOptions): TypedFlatConfigItem {
  return {
    files: [GLOB_HTML],
    languageOptions: {
      parser: parserPlain,
    },
    name: 'vinicunca/formatter/html',
    rules: {
      'format/prettier': [
        ERROR,
        mergePrettierOptions(prettierOptions, {
          parser: 'html',
        }),
      ],
    },
  };
}

function buildGraphqlConfig(prettierOptions: VendoredPrettierOptions): TypedFlatConfigItem {
  return {
    files: [GLOB_GRAPHQL],
    languageOptions: {
      parser: parserPlain,
    },
    name: 'vinicunca/formatter/graphql',
    rules: {
      'format/prettier': [
        ERROR,
        mergePrettierOptions(prettierOptions, {
          parser: 'graphql',
        }),
      ],
    },
  };
}

function getFormattersPackagesToEnsure(options: OptionsFormatters): Array<string | undefined> {
  return [
    'eslint-plugin-format',
    options.markdown && options.slidev
      ? 'prettier-plugin-slidev'
      : undefined,
    options.astro ? 'prettier-plugin-astro' : undefined,
    (options.xml || options.svg)
      ? '@prettier/plugin-xml'
      : undefined,
  ];
}

export async function formatters(
  rawOptions: OptionsFormatters | true = {},
  stylistic: StylisticConfig = {},
): Promise<Array<TypedFlatConfigItem>> {
  const options = resolveFormattersOptions(rawOptions);

  await ensurePackages(getFormattersPackagesToEnsure(options));

  if (options.slidev && options.markdown !== true && options.markdown !== 'prettier') {
    throw new Error('`slidev` option only works when `markdown` is enabled with `prettier`');
  }

  const {
    indent,
    quotes,
    semi,
  } = {
    ...STYLISTIC_CONFIG_DEFAULTS,
    ...stylistic,
  };

  const prettierOptions: VendoredPrettierOptions = Object.assign(
    {
      endOfLine: 'auto',
      printWidth: 120,
      semi,
      singleQuote: quotes === 'single',
      tabWidth: typeof indent === 'number'
        ? indent
        : 2,
      trailingComma: 'all',
      useTabs: indent === 'tab',
    } satisfies VendoredPrettierOptions,
    options.prettierOptions || {},
  );

  const prettierXmlOptions: VendoredPrettierOptions = {
    xmlQuoteAttributes: 'double',
    xmlSelfClosingSpace: true,
    xmlSortAttributesByKey: false,
    xmlWhitespaceSensitivity: 'ignore',
  };

  const dprintOptions = {
    indentWidth: typeof indent === 'number'
      ? indent
      : 2,
    quoteStyle: quotes === 'single'
      ? 'preferSingle'
      : 'preferDouble',
    useTabs: indent === 'tab',
    // TODO: refine the type of `options.dprintOptions` in the future to avoid this ts comment.
    // @ts-expect-error - `options.dprintOptions` is boolean
    ...options.dprintOptions || {},
  };

  const pluginFormat = await interopDefault(import('eslint-plugin-format'));

  const configs: Array<TypedFlatConfigItem> = [
    {
      name: 'vinicunca/formatter/setup',
      plugins: {
        format: pluginFormat,
      },
    },
  ];

  if (options.css) {
    configs.push(...buildCssConfigs(prettierOptions));
  }

  if (options.html) {
    configs.push(buildHtmlConfig(prettierOptions));
  }

  if (options.xml) {
    configs.push(buildXmlLikeConfig(prettierOptions, prettierXmlOptions, [GLOB_XML], 'vinicunca/formatter/xml'));
  }

  if (options.svg) {
    configs.push(buildXmlLikeConfig(prettierOptions, prettierXmlOptions, [GLOB_SVG], 'vinicunca/formatter/svg'));
  }

  if (options.markdown) {
    configs.push(...buildMarkdownConfigs(options, prettierOptions, dprintOptions));
  }

  if (options.astro) {
    configs.push(...await buildAstroConfigs(prettierOptions));
  }

  if (options.graphql) {
    configs.push(buildGraphqlConfig(prettierOptions));
  }

  return configs;
}
