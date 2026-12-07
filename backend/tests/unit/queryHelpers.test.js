const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { escapeRegex, parsePagination } = require('../../utils/queryHelpers');

describe('queryHelpers', () => {
  it('escapes regex metacharacters safely', () => {
    const escaped = escapeRegex('ORD-(2026)+[1].*?^$');
    assert.doesNotThrow(() => new RegExp(escaped, 'i'));
    assert.equal(new RegExp(escaped).test('ORD-(2026)+[1].*?^$'), true);
    assert.equal(escapeRegex(null), '');
  });

  it('clamps page and limit to valid bounds', () => {
    assert.deepEqual(parsePagination({ page: '-3', limit: '5000' }), { page: 1, limit: 100, skip: 0 });
    assert.deepEqual(parsePagination({ page: '3', limit: '25' }), { page: 3, limit: 25, skip: 50 });
    assert.deepEqual(parsePagination({}), { page: 1, limit: 20, skip: 0 });
  });
});
