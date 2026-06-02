'use strict';

const { RuleTester } = require('eslint');
const rule = require('../lib/rules/no-decorative-header');

const ruleTester = new RuleTester({
  languageOptions: { ecmaVersion: 2020, sourceType: 'module' },
});

ruleTester.run('no-decorative-header', rule, {
  valid: [
    // Regular comments — fine
    '// This is a legitimate comment about something non-obvious',
    '// TODO: fix this edge case when input is empty',
    '// HACK: this works around a race condition in the SDK',
    '// Inject formKey from block.key so TextInput can report its value',
    '// The parent should reset loading when action completes',

    // Single dashes — not decorative
    '// Single dash - not decorative',
    '// Two dashes -- still not decorative without framing',

    // Commented-out code — fine (starts with code, not decorative chars)
    '//// const foo = bar();',

    // URL with slashes
    '// https://example.com/some-long-url-with-slashes///',

    // Block comments (not line comments) — skip
    '/* normal block */',

    // Import line (not a comment)
    "import { foo } from './bar';",
  ],

  invalid: [
    // Box-drawing characters framing text
    {
      code: '// ── Config ──',
      output: '',
      errors: [{ messageId: 'decorativeHeader' }],
    },
    {
      code: '// ── Types ──',
      output: '',
      errors: [{ messageId: 'decorativeHeader' }],
    },
    // Full-width separator (all decorative)
    {
      code: '// ════════════════════════════════════',
      output: '',
      errors: [{ messageId: 'decorativeHeader' }],
    },
    // With extra decoration
    {
      code: '// ── LazyBlock (inline) ───────────────',
      output: '',
      errors: [{ messageId: 'decorativeHeader' }],
    },
    {
      code: '// ── BlockRendererInner ───────────────',
      output: '',
      errors: [{ messageId: 'decorativeHeader' }],
    },
    {
      code: '// ── Exports ──────────────────────────',
      output: '',
      errors: [{ messageId: 'decorativeHeader' }],
    },
    // ASCII decorative
    {
      code: '// --- Section ---',
      output: '',
      errors: [{ messageId: 'decorativeHeader' }],
    },
    {
      code: '// ===== Section =====',
      output: '',
      errors: [{ messageId: 'decorativeHeader' }],
    },
    // Suffixed decorative
    {
      code: '// Section //////////////////',
      output: '',
      errors: [{ messageId: 'decorativeHeader' }],
    },
    // Prefixed decorative
    {
      code: '// ────────────── Config',
      output: '',
      errors: [{ messageId: 'decorativeHeader' }],
    },
  ],
});

console.log('✓ no-decorative-header: all tests passed');
