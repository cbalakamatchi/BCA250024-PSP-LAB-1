/**
 * Google Apps Script Backend (code.js / Code.gs)
 * C & Python Online Laboratory & Examination System
 * Hindustan Institute of Technology and Science (HITS)
 *
 * (Exact JavaScript mirror of Code.gs for direct copy/paste into Google Apps Script editor)
 */
// Re-export full Code.gs
module.exports = require('fs').readFileSync(require('path').join(__dirname, 'Code.gs'), 'utf8');
