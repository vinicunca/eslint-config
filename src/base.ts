import type { Linter } from 'eslint';
import type { RuleOptions } from './typegen';
import type { Awaitable, ConfigNames, OptionsConfig, TypedFlatConfigItem } from './types';
import { isBoolean } from '@vinicunca/perkakas';
import { FlatConfigComposer } from 'eslint-flat-config-utils';
import { findUpSync } from 'find-up-simple';
import { isPackageExists } from 'local-pkg';
import {
  angular,
  antislop,
  astro,
  command,
  comments,
  disables,
  e18e,
  ignores,
  imports,
  javascript,
  jsdoc,
  jsonc,
  jsx,
  markdown,
  mdx,
  nextjs,
  node,
  perfectionist,
  pnpm,
  react,
  solid,
  sortPackageJson,
  sortTsconfig,
  stylistic,
  svelte,
  test,
  toml,
  typescript,
  unicorn,
  unocss,
  vue,
  yaml,
} from './configs';
import { formatters } from './configs/formatters';
import { regexp } from './configs/regexp';
import { interopDefault, isInEditorEnv } from './utils';

const flatConfigProps = [
  'name',
  'languageOptions',
  'linterOptions',
  'processor',
  'plugins',
  'rules',
  'settings',
] satisfies Array<keyof TypedFlatConfigItem>;

const VuePackages = [
  'vue',
  'nuxt',
  'vitepress',
  '@slidev/cli',
];

export const defaultPluginRenaming = {
  '@eslint-react': 'react',
  '@next/next': 'next',
  '@stylistic': 'style',
  '@typescript-eslint': 'ts',
  'import-lite': 'import',
  'n': 'node',
  'vitest': 'test',
  'yml': 'yaml',
};

/**
 * Construct an array of ESLint flat config items.
 *
 * @param options
 *  The options for generating the ESLint configurations.
 * @param userConfigs
 *  The user configurations to be merged with the generated configurations.
 * @returns
 *  The merged ESLint configurations.
 */
// eslint-disable-next-line sonarjs/cognitive-complexity
export function vinicuncaESLint(
  options: OptionsConfig & Omit<TypedFlatConfigItem, 'files' | 'ignores'> = {},
  ...userConfigs: Array<Awaitable<TypedFlatConfigItem | Array<TypedFlatConfigItem> | FlatConfigComposer<any, any> | Array<Linter.Config>>>
): FlatConfigComposer<TypedFlatConfigItem, ConfigNames> {
  const {
    angular: enableAngular = false,
    antislop: enableAntislop = true,
    astro: enableAstro = false,
    autoRenamePlugins = true,
    componentExts = [],
    e18e: enableE18e = true,
    gitignore: enableGitignore = true,
    ignores: userIgnores = [],
    imports: enableImports = true,
    jsdoc: enableJsdoc = true,
    jsx: enableJsx = true,
    mdx: enableMdx = false,
    nextjs: enableNextjs = false,
    node: enableNode = true,
    perfectionist: enablePerfectionist = true,
    pnpm: enableCatalogs = !!findUpSync('pnpm-workspace.yaml'),
    react: enableReact = false,
    regexp: enableRegexp = true,
    solid: enableSolid = false,
    svelte: enableSvelte = false,
    type: appType = 'app',
    typescript: enableTypeScript = isPackageExists('typescript') || isPackageExists('@typescript/native-preview'),
    unicorn: enableUnicorn = true,
    unocss: enableUnoCSS = false,
    vue: enableVue = VuePackages.some((i) => isPackageExists(i)),
  } = options;

  let isInEditor = options.isInEditor;
  if (isInEditor == null) {
    isInEditor = isInEditorEnv();
    if (isInEditor) {
      // eslint-disable-next-line no-console
      console.log('[@vinicunca/eslint-config] Detected running in editor, some rules are disabled.');
    }
  }

  // eslint-disable-next-line no-nested-ternary
  const stylisticOptions = options.stylistic === false
    ? false

    : typeof options.stylistic === 'object'
      ? options.stylistic
      : {};

  if (stylisticOptions && !('jsx' in stylisticOptions)) {
    stylisticOptions.jsx = typeof enableJsx === 'object'
      ? true
      : enableJsx;
  }

  const configs: Array<Awaitable<Array<TypedFlatConfigItem>>> = [];

  if (enableGitignore) {
    if (!isBoolean(enableGitignore)) {
      configs.push(
        interopDefault(import('eslint-config-flat-gitignore')).then((r) => [
          r({
            name: 'vinicunca/gitignore',
            ...enableGitignore,
          }),
        ]),
      );
    } else {
      configs.push(
        interopDefault(import('eslint-config-flat-gitignore')).then((r) => [
          r({
            name: 'vinicunca/gitignore',
            strict: false,
          }),
        ]),
      );
    }
  }

  const typescriptOptions = resolveSubOptions(options, 'typescript');
  const tsconfigPath = 'tsconfigPath' in typescriptOptions
    ? typescriptOptions.tsconfigPath
    : undefined;

  configs.push(
    ignores(userIgnores, !enableTypeScript),

    javascript({
      isInEditor,
      overrides: getOverrides(options, 'javascript'),
    }),

    comments(),

    command(),
  );

  if (enablePerfectionist) {
    configs.push(
      perfectionist({
        overrides: getOverrides(options, 'perfectionist'),
      }),
    );
  }

  if (enableNode) {
    configs.push(
      node(),
    );
  }

  if (enableJsdoc) {
    configs.push(
      jsdoc({
        stylistic: stylisticOptions,
      }),
    );
  }

  if (enableImports) {
    configs.push(
      imports({
        stylistic: stylisticOptions,
        ...resolveSubOptions(options, 'imports'),
      }),
    );
  }

  if (enableE18e) {
    configs.push(
      e18e({
        isInEditor,
        ...enableE18e === true
          ? {}
          : enableE18e,
      }),
    );
  }

  if (enableUnicorn) {
    configs.push(
      unicorn(enableUnicorn === true
        ? {}
        : enableUnicorn),
    );
  }

  if (enableVue) {
    componentExts.push('vue');
  }

  if (enableJsx) {
    configs.push(jsx(enableJsx === true
      ? {}
      : enableJsx));
  }

  if (enableTypeScript) {
    configs.push(
      typescript({
        ...typescriptOptions,
        componentExts,
        overrides: getOverrides(options, 'typescript'),
        type: appType,
      }),
    );
  }

  // Registered after the TypeScript config so its `ts/no-explicit-any` override takes effect
  if (enableAntislop) {
    configs.push(
      antislop({
        ...resolveSubOptions(options, 'antislop'),
        overrides: getOverrides(options, 'antislop'),
        typescript: !!enableTypeScript,
      }),
    );
  }

  if (stylisticOptions) {
    configs.push(stylistic({
      ...stylisticOptions,
      lessOpinionated: options.lessOpinionated,
      overrides: getOverrides(options, 'stylistic'),
    }));
  }

  if (enableRegexp) {
    configs.push(
      regexp(isBoolean(enableRegexp)
        ? {}
        : enableRegexp),
    );
  }

  if (options.test ?? true) {
    configs.push(
      test({
        isInEditor,
        overrides: getOverrides(options, 'test'),
      }),
    );
  }

  if (enableVue) {
    configs.push(
      vue({
        ...resolveSubOptions(options, 'vue'),
        overrides: getOverrides(options, 'vue'),
        stylistic: stylisticOptions,
        typescript: !!enableTypeScript,
      }),
    );
  }

  if (enableReact) {
    configs.push(
      react({
        ...typescriptOptions,
        ...resolveSubOptions(options, 'react'),
        overrides: getOverrides(options, 'react'),
        tsconfigPath,
      }),
    );
  }

  if (enableNextjs) {
    configs.push(
      nextjs({
        overrides: getOverrides(options, 'nextjs'),
      }),
    );
  }

  if (enableSolid) {
    configs.push(
      solid({
        overrides: getOverrides(options, 'solid'),
        tsconfigPath,
        typescript: !!enableTypeScript,
      }),
    );
  }

  if (enableSvelte) {
    configs.push(
      svelte({
        overrides: getOverrides(options, 'svelte'),
        stylistic: stylisticOptions,
        typescript: !!enableTypeScript,
      }),
    );
  }

  if (enableUnoCSS) {
    configs.push(
      unocss({
        ...resolveSubOptions(options, 'unocss'),
        overrides: getOverrides(options, 'unocss'),
      }),
    );
  }

  if (enableAstro) {
    configs.push(
      astro({
        overrides: getOverrides(options, 'astro'),
        stylistic: stylisticOptions,
      }),
    );
  }

  if (options.jsonc ?? true) {
    configs.push(
      jsonc({
        overrides: getOverrides(options, 'jsonc'),
        stylistic: stylisticOptions,
      }),
      sortPackageJson(),
      sortTsconfig(),
    );
  }

  if (enableCatalogs) {
    const optionsPnpm = resolveSubOptions(options, 'pnpm');
    configs.push(
      pnpm({
        isInEditor,
        json: options.jsonc !== false,
        stylistic: stylisticOptions,
        yaml: options.yaml !== false,
        ...optionsPnpm,
      }),
    );
  }

  if (options.yaml ?? true) {
    configs.push(
      yaml({
        overrides: getOverrides(options, 'yaml'),
        stylistic: stylisticOptions,
      }),
    );
  }

  if (options.toml ?? true) {
    configs.push(
      toml({
        overrides: getOverrides(options, 'toml'),
        stylistic: stylisticOptions,
      }),
    );
  }

  if (options.markdown ?? true) {
    configs.push(
      markdown(
        {
          ...resolveSubOptions(options, 'markdown'),
          componentExts,
          overrides: getOverrides(options, 'markdown'),
        },
      ),
    );
  }

  if (options.formatters) {
    configs.push(
      formatters(
        options.formatters,
        isBoolean(stylisticOptions)
          ? {}
          : stylisticOptions,
      ),
    );
  }

  if (enableMdx) {
    configs.push(
      mdx({
        componentExts,
        overrides: getOverrides(options, 'mdx'),
      }),
    );
  }

  // Registered after the formatters, whose plain HTML parser would crash the `angular-template` rules
  if (enableAngular) {
    configs.push(
      angular({
        overrides: getOverrides(options, 'angular'),
      }),
    );
  }

  configs.push(
    disables(),
  );

  if ('files' in options) {
    throw new Error('[@vinicunca/eslint-config] The first argument should not contain the "files" property as the options are supposed to be global. Place it in the second or later config instead.');
  }

  /**
   * User can optionally pass a flat config item to the first argument.
   * We pick the known keys as ESLint would do schema validation
   */
  const fusedConfig = flatConfigProps.reduce((acc, key) => {
    if (key in options) {
      acc[key] = options[key] as any;
    };
    return acc;
  }, {} as TypedFlatConfigItem);

  if (Object.keys(fusedConfig).length) {
    configs.push([fusedConfig]);
  };

  let composer = new FlatConfigComposer<TypedFlatConfigItem, ConfigNames>();

  composer = composer
    .append(
      ...configs,
      ...userConfigs as any,
    );

  if (autoRenamePlugins) {
    composer = composer
      .renamePlugins(defaultPluginRenaming);
  }

  if (isInEditor) {
    composer = composer
      .disableRulesFix([
        'unused-imports/no-unused-imports',
        'test/no-focused-tests',
        'prefer-const',
      ], {
        builtinRules: () => import(['eslint', 'use-at-your-own-risk'].join('/')).then((r) => r.builtinRules),
      });
  }

  return composer;
}

function getOverrides<K extends keyof OptionsConfig>(
  options: OptionsConfig,
  key: K,
): Partial<Linter.RulesRecord & RuleOptions> {
  const sub = resolveSubOptions(options, key);

  return {
    ...'overrides' in sub
      ? sub.overrides
      : {},
  };
}

export type ResolvedOptions<T> = T extends boolean
  ? never
  : NonNullable<T>;

function resolveSubOptions<K extends keyof OptionsConfig>(
  options: OptionsConfig,
  key: K,
): ResolvedOptions<OptionsConfig[K]> {
  return isBoolean(options[key])
    ? {} as any
    : options[key] || {} as any;
}
