import type { OptionsOverrides, Rules, TypedFlatConfigItem } from '../types';

import { ERROR, OFF } from '../flags';
import { GLOB_HTML, GLOB_TS } from '../globs';
import { ensurePackages, interopDefault } from '../utils';

export async function angular(
  options: OptionsOverrides = {},
): Promise<Array<TypedFlatConfigItem>> {
  const {
    overrides = {},
  } = options;

  await ensurePackages([
    '@angular-eslint/eslint-plugin',
    '@angular-eslint/eslint-plugin-template',
    '@angular-eslint/template-parser',
  ]);

  const [
    pluginAngular,
    pluginAngularTemplate,
    parserAngularTemplate,
  ] = await Promise.all([
    interopDefault(import('@angular-eslint/eslint-plugin')),
    interopDefault(import('@angular-eslint/eslint-plugin-template')),
    interopDefault(import('@angular-eslint/template-parser')),
  ] as const);

  const angularTsRules: Rules = {};
  const angularTemplateRules: Rules = {};
  Object.entries(overrides).forEach(([key, value]) => {
    if (key.startsWith('angular/')) {
      angularTsRules[key] = value;
    }
    if (key.startsWith('angular-template/')) {
      angularTemplateRules[key] = value;
    }
  });

  return [
    {
      name: 'vinicunca/angular/setup',
      plugins: {
        'angular': pluginAngular,
        'angular-template': pluginAngularTemplate,
      },
    },
    {
      files: [GLOB_TS],
      name: 'vinicunca/angular/rules/ts',
      processor: pluginAngularTemplate.processors['extract-inline-html'] as TypedFlatConfigItem['processor'],
      rules: {
        'angular/contextual-lifecycle': ERROR,
        'angular/no-empty-lifecycle-method': ERROR,
        'angular/no-input-rename': ERROR,
        'angular/no-inputs-metadata-property': ERROR,
        'angular/no-output-native': ERROR,
        'angular/no-output-on-prefix': ERROR,
        'angular/no-output-rename': ERROR,
        'angular/no-outputs-metadata-property': ERROR,
        'angular/prefer-inject': ERROR,
        'angular/prefer-standalone': ERROR,
        'angular/use-lifecycle-interface': ERROR,
        'angular/use-pipe-transform-interface': ERROR,

        ...angularTsRules,
      },
    },
    {
      files: [GLOB_HTML],
      languageOptions: {
        parser: parserAngularTemplate,
      },
      name: 'vinicunca/angular/rules/template',
      rules: {
        'angular-template/banana-in-box': ERROR,
        'angular-template/eqeqeq': ERROR,
        'angular-template/no-negated-async': ERROR,
        'angular-template/prefer-control-flow': ERROR,

        // These style rules misfire on templates extracted from inline `template` strings
        'style/indent': OFF,
        'style/no-multiple-empty-lines': [
          ERROR,
          { max: 1 },
        ],
        'style/no-trailing-spaces': OFF,

        ...angularTemplateRules,
      },
    },
  ];
}
