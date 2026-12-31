import type { OptionsConfig } from '../src/types';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { vinicuncaESLint } from '../src';

async function createESLint(options: OptionsConfig = {}, ...userConfigs: Array<any>) {
  return new ESLint({
    fix: true,
    overrideConfigFile: true,
    overrideConfig: await vinicuncaESLint({
      formatters: false,
      mdx: true,
      react: false,
      stylistic: false,
      typescript: false,
      ...options,
    }, ...userConfigs) as any,
  });
}

describe('mdx', () => {
  it('is disabled by default', async () => {
    const configs = await vinicuncaESLint();
    expect(configs.some((config) => config.name?.startsWith('vinicunca/mdx/'))).toBe(false);
  });

  it('parses and lints MDX when enabled', async () => {
    const eslint = await createESLint(
      {},
      {
        languageOptions: {
          globals: {
            Foo: 'readonly',
          },
        },
      },
    );
    const [result] = await eslint.lintText('<Foo bar="baz" />\n', { filePath: 'test.mdx' });

    expect(result.messages).toEqual([]);
  });

  it('reports undeclared MDX components', async () => {
    const eslint = await createESLint();
    const [result] = await eslint.lintText('<Foo bar="baz" />\n', { filePath: 'test.mdx' });

    expect(result.messages).toEqual([
      expect.objectContaining({
        ruleId: 'no-undef',
      }),
    ]);
  });

  it('lints and autofixes fenced code blocks in MDX', async () => {
    const eslint = await createESLint({
      stylistic: true,
      typescript: true,
    });
    const input = [
      '# Hello',
      '',
      '```ts',
      'const   x:  number =  1;',
      '```',
      '',
    ].join('\n');

    const [result] = await eslint.lintText(input, { filePath: 'test.mdx' });

    expect(result.messages).toEqual([]);
    expect(result.output).toBe([
      '# Hello',
      '',
      '```ts',
      'const x: number = 1;',
      '```',
      '',
    ].join('\n'));
  });

  it('does not append semicolons to JSX blocks', async () => {
    const eslint = await createESLint(
      { stylistic: true },
      {
        languageOptions: {
          globals: { Foo: 'readonly' },
        },
      },
    );
    const input = '<Foo>\n  hello\n</Foo>\n';
    const [result] = await eslint.lintText(input, { filePath: 'test.mdx' });

    expect(result.messages).toEqual([]);
    expect(result.output ?? input).toBe(input);
  });

  it('excludes MDX virtual code blocks from type-aware TypeScript linting', async () => {
    const eslint = await createESLint({
      react: true,
      stylistic: true,
      typescript: {
        tsconfigPath: './tsconfig.json',
      },
    });
    const input = [
      '# Type-aware test',
      '',
      '```ts',
      'const x: number = 1',
      '```',
      '',
    ].join('\n');

    const [result] = await eslint.lintText(input, { filePath: 'test.mdx' });

    expect(result.messages).toEqual([]);
  });

  it('formats MDX with Prettier when formatters.markdown is enabled without mdx linting', async () => {
    const eslint = await createESLint({
      formatters: {
        markdown: true,
      },
      markdown: false,
      mdx: false,
    });
    const [result] = await eslint.lintText('#   Hello,   world!\n', { filePath: 'test.mdx' });

    expect(result.messages).toEqual([]);
    expect(result.output).toBe('# Hello, world!\n');
  });
});
