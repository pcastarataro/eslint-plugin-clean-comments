'use strict';

/**
 * @fileoverview
 * Disallows decorative section headers in comments — lines like:
 *   // ── Section ──
 *   // ═══ Section ═══
 *   // --- Section ---
 *   // Section ///////////////////
 *   // ============================
 *
 * These add visual noise without conveying information that the code
 * structure doesn't already provide.
 */

const COMMENT_PREFIX = /^(?:\/\/|\/\*|\s|\*)+\s*/;

/**
 * Check if a comment line is a decorative header.
 *
 * Strategy: strip the `//` prefix, then check if the remaining
 * text matches one of these patterns:
 *
 *   a) Entirely decorative: "═══════════════"
 *   b) Framed: starts AND ends with 2+ decorative chars
 *      (e.g. "── Config ──" or "═══ Section ═══")
 *   c) Suffixed: text followed by 6+ decorative chars
 *      (e.g. "Section ///////////////////")
 *   d) Prefixed: 6+ decorative chars followed by text
 *      (e.g. "────────────── Section")
 */
function isDecorativeComment(text) {
  const inner = text.replace(COMMENT_PREFIX, '').trim();
  if (!inner) return false;

  // Decorative characters: ─ ═ = * # / ~ - and whitespace
  // NOTE: `-` must be at the end of the char class to avoid range errors
  const decChars = '\\─\\═\\=\\*\\#\\/\\~\\-';

  const onlyDec  = new RegExp('^[' + decChars + '\\s]{4,}$');
  const framed   = new RegExp('^[' + decChars + ']{2,}.+?[' + decChars + ']{2,}$');
  const suffixed = new RegExp('^.+?[' + decChars + ']{6,}$');
  const prefixed = new RegExp('^[' + decChars + ']{6,}.+?$');

  if (onlyDec.test(inner) && inner.length >= 4) return true;
  if (framed.test(inner)) return true;
  if (suffixed.test(inner)) return true;
  if (prefixed.test(inner)) return true;

  return false;
}

module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow decorative section header comments that add visual noise without conveying information.',
      recommended: true,
    },
    fixable: 'whitespace',
    schema: [],
    messages: {
      decorativeHeader:
        'Decorative section headers add visual noise without value. ' +
        'The code structure already communicates grouping.',
    },
  },

  create(context) {
    const sourceCode = context.sourceCode;

    return {
      Program() {
        for (const comment of sourceCode.getAllComments()) {
          if (comment.type !== 'Line') continue;

          const text = sourceCode.getText(comment);

          if (isDecorativeComment(text)) {
            context.report({
              loc: comment.loc,
              messageId: 'decorativeHeader',
              fix(fixer) {
                // Remove the decorative comment line including its newline
                const range = comment.range;
                const lineEnd = range[1];
                // Also eat the following newline to avoid blank lines
                const textAfter = sourceCode.getText().slice(lineEnd, lineEnd + 1);
                const end = textAfter === '\n' ? lineEnd + 1 : lineEnd;
                return fixer.removeRange([range[0], end]);
              },
            });
          }
        }
      },
    };
  },
};
