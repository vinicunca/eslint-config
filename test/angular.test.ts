import type { OptionsConfig } from '../src/types';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { vinicuncaESLint } from '../src/base';
import { OFF } from '../src/flags';

async function lint(code: string, filePath: string, options: OptionsConfig = {}) {
  const eslint = new ESLint({
    overrideConfig: await vinicuncaESLint({
      angular: true,
      gitignore: false,
      pnpm: false,
      typescript: true,
      vue: false,
      ...options,
    }) as any,
    overrideConfigFile: true,
  });
  const [result] = await eslint.lintText(code, { filePath });
  expect(result.messages.filter((message) => message.fatal)).toEqual([]);
  return result.messages.map((message) => message.ruleId);
}

const component = `import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-demo',
  template: '<app-child ([value])="value" />',
})
export class DemoComponent {
  @Input('alias') value = '';

  ngOnInit(): void {}
}
`;

const template = '<app-child ([value])="value" />\n<p *ngIf="value == 1">{{ value }}</p>\n';

describe('angular', () => {
  it('lints component classes and their inline templates', async () => {
    const rules = await lint(component, 'demo.component.ts');

    expect(rules).toContain('angular/no-input-rename');
    expect(rules).toContain('angular/no-empty-lifecycle-method');
    expect(rules).toContain('angular/use-lifecycle-interface');
    expect(rules).toContain('angular-template/banana-in-box');
  });

  it.each([false, true])('lints external templates with formatters: %s', async (formatters) => {
    const rules = await lint(template, 'demo.component.html', { formatters });

    expect(rules).toContain('angular-template/banana-in-box');
    expect(rules).toContain('angular-template/eqeqeq');
    expect(rules).toContain('angular-template/prefer-control-flow');
  });

  it('routes overrides to the matching plugin', async () => {
    const angular: OptionsConfig['angular'] = {
      overrides: {
        'angular-template/banana-in-box': OFF,
        'angular/no-input-rename': OFF,
      },
    };
    const rules = [
      ...await lint(component, 'demo.component.ts', { angular }),
      ...await lint(template, 'demo.component.html', { angular }),
    ];

    expect(rules).not.toContain('angular/no-input-rename');
    expect(rules).not.toContain('angular-template/banana-in-box');
    expect(rules).toContain('angular/use-lifecycle-interface');
    expect(rules).toContain('angular-template/eqeqeq');
  });
});
