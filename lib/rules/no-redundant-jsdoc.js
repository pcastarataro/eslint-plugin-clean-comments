'use strict';

/**
 * @fileoverview
 * Disallows JSDoc comments that merely restate the function/variable name.
 *
 * Good:  /** Explains why we need this workaround *\/
 * Bad:   /** useScreen — fetches a full ScreenResponse *\/
 *        export function useScreen(...)
 *
 * The function name and signature already tell you what it does.
 * JSDoc should explain WHY or document non-obvious behavior.
 */

/**
 * Extract the first meaningful description line from a JSDoc comment.
 */
function extractDescription(jsdoc) {
  const text = jsdoc.value;

  // Take first non-empty, non-tag line from the JSDoc body.
  // Handles both single-line (/** desc */) and multi-line.
  const lines = text.split('\n');
  for (const raw of lines) {
    // Strip leading whitespace and optional `*`
    const line = raw.replace(/^\s*\*\s?/, '').trim();
    if (!line) continue;
    // Skip tag lines (@param, @returns, @deprecated, etc.)
    if (/^@\w+/.test(line)) continue;
    return line;
  }

  return '';
}

/**
 * Check if a description is just restating the function name.
 */
function isRedundant(desc, name) {
  if (!desc || !name) return false;

  const lowerDesc = desc.toLowerCase();
  const lowerName = name.toLowerCase();

  // Exact match
  if (lowerDesc === lowerName) return true;

  // Starts with "name —", "name: ", "name - ", "name, "
  const separators = [' — ', ' – ', ' - ', ':', ',', ' '];
  for (const sep of separators) {
    const prefix = lowerName + sep;
    if (lowerDesc.startsWith(prefix)) return true;
  }

  // Split camelCase: CompactFallback → compact fallback
  const nameAsWords = name
    .replace(/([A-Z])/g, ' $1')
    .trim()
    .toLowerCase();
  if (lowerDesc.startsWith(nameAsWords + ' ')) return true;

  return false;
}

/**
 * Get the name from a declaration node.
 */
function getNodeName(node) {
  if (!node) return null;

  // export function foo() / export const foo = ...
  if (node.type === 'ExportNamedDeclaration') {
    if (node.declaration) {
      return getNodeName(node.declaration);
    }
    return null;
  }

  // function foo()
  if (node.type === 'FunctionDeclaration' && node.id) {
    return node.id.name;
  }

  // const foo = ...
  if (node.type === 'VariableDeclarator' && node.id) {
    return node.id.type === 'Identifier' ? node.id.name : null;
  }

  // const foo = ...
  if (node.type === 'VariableDeclaration') {
    if (node.declarations?.length === 1) {
      return getNodeName(node.declarations[0]);
    }
    return null;
  }

  // class method
  if (node.type === 'MethodDefinition' && node.key) {
    return node.key.type === 'Identifier' ? node.key.name : null;
  }

  // Property in object literal
  if (node.type === 'Property' && node.key) {
    return node.key.type === 'Identifier' ? node.key.name : null;
  }

  // AssignmentExpression: exports.foo = ...
  if (node.type === 'AssignmentExpression' && node.left) {
    if (node.left.type === 'MemberExpression' && node.left.property) {
      return node.left.property.type === 'Identifier' ? node.left.property.name : null;
    }
  }

  return null;
}

module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow JSDoc that merely restates the function/variable name without adding non-obvious information.',
      recommended: true,
    },
    schema: [
      {
        type: 'object',
        properties: {
          allowExportNamed: {
            type: 'boolean',
            description: 'Skip checks on `export function` and `export const` statements.',
            default: false,
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      redundantJsdoc:
        'This JSDoc just restates the function name "{{ name }}". ' +
        'JSDoc should explain WHY, not WHAT — the function name and signature already tell you what it does.',
    },
  },

  create(context) {
    const sourceCode = context.sourceCode;

    /**
     * Find the JSDoc comment immediately before a given node.
     * Uses token-based lookup for reliability across node types.
     *
     * For VariableDeclarator (const foo = ...), the JSDoc lives before
     * `const`, not before foo — so we walk up to the declaration keyword.
     */
    function findJSDocBefore(node) {
      // VariableDeclarator → use parent VariableDeclaration (has `const`/`let`/`var`)
      const target = node.type === 'VariableDeclarator' && node.parent.type === 'VariableDeclaration'
        ? node.parent
        : node;

      const firstToken = sourceCode.getFirstToken(target);
      if (!firstToken) return null;

      const comments = sourceCode.getCommentsBefore(firstToken);
      if (!comments || comments.length === 0) return null;

      // Take the last comment before the first token
      const last = comments[comments.length - 1];
      if (last.type !== 'Block') return null;

      // Check it's actually a JSDoc (/** ... */)
      const raw = sourceCode.getText(last);
      if (raw.startsWith('/**') && raw.endsWith('*/')) {
        return last;
      }
      return null;
    }

    function checkNode(node) {
      const name = getNodeName(node);
      if (!name) return;

      const jsdoc = findJSDocBefore(node);
      if (!jsdoc) return;

      const desc = extractDescription(jsdoc);
      if (!desc) return;

      if (isRedundant(desc, name)) {
        context.report({
          node,
          loc: jsdoc.loc,
          messageId: 'redundantJsdoc',
          data: { name },
        });
      }
    }

    return {
      // export function / export const
      ExportNamedDeclaration: checkNode,
      // function foo()
      FunctionDeclaration: checkNode,
      // const foo = () => {} (exported or not)
      VariableDeclarator(node) {
        if (node.init &&
            (node.init.type === 'FunctionExpression' ||
             node.init.type === 'ArrowFunctionExpression')) {
          checkNode(node);
        }
      },
    };
  },
};
