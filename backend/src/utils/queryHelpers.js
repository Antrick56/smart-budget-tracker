'use strict';

const DEFAULT_PAGE_SIZE = 1000;

/**
 * Fetch all rows across Supabase/PostgREST's 1,000-row response cap
 * by paging sequentially using .range(from, to).
 */
async function fetchAllRows(buildPageQuery, pageSize = DEFAULT_PAGE_SIZE) {
  const rows = [];
  let from = 0;

  while (true) {
    const to = from + pageSize - 1;
    const { data, error } = await buildPageQuery(from, to);
    if (error) throw error;

    const batch = data || [];
    rows.push(...batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }

  return rows;
}

function parsePositiveIntParam(val, fieldName) {
  const str = String(val).trim();
  if (!/^\d+$/.test(str)) {
    const err = new Error(`${fieldName} must be a positive integer.`);
    err.statusCode = 400;
    throw err;
  }
  const num = Number(str);
  if (!Number.isSafeInteger(num) || num <= 0) {
    const err = new Error(`${fieldName} must be a positive integer.`);
    err.statusCode = 400;
    throw err;
  }
  return num;
}

function parseIntRangeParam(val, fieldName, min, max) {
  const str = String(val).trim();
  if (!/^-?\d+$/.test(str)) {
    const err = new Error(`${fieldName} must be an integer between ${min} and ${max}.`);
    err.statusCode = 400;
    throw err;
  }
  const num = Number(str);
  if (!Number.isSafeInteger(num) || num < min || num > max) {
    const err = new Error(`${fieldName} must be between ${min} and ${max}.`);
    err.statusCode = 400;
    throw err;
  }
  return num;
}

function parseDateParam(val, fieldName) {
  const str = String(val).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const err = new Error(`${fieldName} must be a valid YYYY-MM-DD date.`);
    err.statusCode = 400;
    throw err;
  }
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    const err = new Error(`${fieldName} must be a valid calendar date.`);
    err.statusCode = 400;
    throw err;
  }
  return str;
}

function roundCurrency(value) {
  return Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
}

module.exports = {
  fetchAllRows,
  parsePositiveIntParam,
  parseIntRangeParam,
  parseDateParam,
  roundCurrency,
};
