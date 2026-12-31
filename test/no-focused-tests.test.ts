import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { vinicuncaESLint } from '../src';

describe('test/no-focused-tests', () => {
  async function createESLint() {
    return new ESLint({
      fix: true,
      overrideConfigFile: true,
      overrideConfig: await vinicuncaESLint({
        formatters: false,
        isInEditor: false,
        stylistic: false,
        typescript: false,
      }) as any,
    });
  }

  const code = [
    'import { describe, it, test } from \'vitest\';',
    '',
    'describe.only(\'suite\', () => {',
    '  it.only(\'case\', () => {});',
    '});',
    'test.only(\'another case\', () => {});',
    '',
  ].join('\n');

  it('should report focused tests', async () => {
    const eslint = await createESLint();

    const [result] = await eslint.lintText(code, { filePath: 'foo.test.js' });
    const errors = result.messages.filter((msg) => msg.ruleId === 'test/no-focused-tests');

    expect(errors.map((msg) => [msg.line, msg.severity])).toEqual([
      [3, 2],
      [4, 2],
      [6, 2],
    ]);
  });

  it('should not remove `.only` when fixing', async () => {
    const eslint = await createESLint();

    const [result] = await eslint.lintText(code, { filePath: 'foo.test.js' });

    expect(result.output ?? code).toContain('it.only(');
  });
});
