'use strict';

const { RuleTester } = require('eslint');
const rule = require('../lib/rules/no-redundant-jsdoc');

const ruleTester = new RuleTester({
  languageOptions: { ecmaVersion: 2020, sourceType: 'module' },
});

ruleTester.run('no-redundant-jsdoc', rule, {
  valid: [
    // No JSDoc at all — fine
    `function handleAction(action, deps) {}`,

    // JSDoc with parameter docs but no description
    {
      code: `
        /**
         * @param action - the action to handle
         */
        function handleAction(action) {}
      `,
    },

    // JSDoc that explains WHY
    {
      code: `
        /**
         * Retry with exponential backoff because the upstream API is flaky.
         */
        function fetchWithRetry(url) {}
      `,
    },

    // JSDoc that documents non-obvious return value shape
    {
      code: `
        /**
         * Returns a tuple of [data, error, loading] where loading is true
         * while the request is in flight.
         */
        function useQuery(key) {}
      `,
    },

    // JSDoc with explanation not just restating name
    {
      code: `
        /**
         * We inline this component to avoid a circular dependency
         * between BlockRenderer and the primitives module.
         */
        const LazyBlockInner = () => {};
      `,
    },

    // Arrow function without JSDoc — fine
    {
      code: `const fn = () => {};`,
    },

    // JSDoc that describes something different from the name
    {
      code: `
        /**
         * Wraps the RN primitives with SDUI prop forwarding.
         */
        function RN_Text(props) {}
      `,
    },

    // Class method with useful JSDoc
    {
      code: `
        class Foo {
          /**
           * Forces a recalculation of the internal cache.
           * Call this after updating any source data.
           */
          recalculate() {}
        }
      `,
    },
  ],

  invalid: [
    // Starts with function name
    {
      code: `
        /**
         * useScreen — fetches a full ScreenResponse (legacy monolithic endpoint).
         */
        export function useScreen(route) {}
      `,
      errors: [{ messageId: 'redundantJsdoc' }],
    },
    // Name repeated verbatim
    {
      code: `
        /** resolveServerUrl resolves the server URL */
        function resolveServerUrl(url) {}
      `,
      errors: [{ messageId: 'redundantJsdoc' }],
    },
    // Variable declaration with JSDoc restating name
    {
      code: `
        /**
         * useScreenData — fetches the dynamic data for a route.
         */
        const useScreenData = ({ route }) => {};
      `,
      errors: [{ messageId: 'redundantJsdoc' }],
    },
    // Name with colon separator
    {
      code: `
        /** useTemplate: fetches the structural layout for a route */
        function useTemplate(route) {}
      `,
      errors: [{ messageId: 'redundantJsdoc' }],
    },
    // Name with dash separator
    {
      code: `
        /** resolvePlaceholder - resolve a template placeholder against data */
        function resolvePlaceholder(template, data) {}
      `,
      errors: [{ messageId: 'redundantJsdoc' }],
    },
    // CompactFallback (name is clear already)
    {
      code: `
        /** Compact fallback for inline/section use — smaller, less intrusive */
        export const CompactFallback = () => {};
      `,
      errors: [{ messageId: 'redundantJsdoc' }],
    },
  ],
});

console.log('✓ no-redundant-jsdoc: all tests passed');
