'use strict';

const noDecorativeHeader = require('./lib/rules/no-decorative-header');
const noRedundantJsdoc = require('./lib/rules/no-redundant-jsdoc');

module.exports = {
  rules: {
    'no-decorative-header': noDecorativeHeader,
    'no-redundant-jsdoc': noRedundantJsdoc,
  },
  configs: {
    recommended: {
      plugins: ['clean-comments'],
      rules: {
        'clean-comments/no-decorative-header': 'warn',
        'clean-comments/no-redundant-jsdoc': 'warn',
      },
    },
    strict: {
      plugins: ['clean-comments'],
      rules: {
        'clean-comments/no-decorative-header': 'error',
        'clean-comments/no-redundant-jsdoc': 'error',
      },
    },
  },
};
