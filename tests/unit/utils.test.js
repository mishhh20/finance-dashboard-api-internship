const { AppError } = require('../../src/utils/AppError');
const { getPagination, getPaginationMeta } = require('../../src/utils/pagination');

describe('AppError', () => {
  it('assigns the correct statusCode and status for a 4xx error', () => {
    const err = new AppError('Not found', 404);
    expect(err.statusCode).toBe(404);
    expect(err.status).toBe('fail');
    expect(err.expose).toBe(true);
    expect(err.message).toBe('Not found');
  });

  it('assigns status "error" for a 5xx code', () => {
    const err = new AppError('Server error', 500);
    expect(err.status).toBe('error');
  });
});

describe('getPagination', () => {
  it('parses page and limit from query strings and computes offset', () => {
    const result = getPagination({ page: '2', limit: '10' });
    expect(result.page).toBe(2);
    expect(result.limit).toBe(10);
    expect(result.offset).toBe(10);
  });

  it('falls back to page 1 and limit 20 when query is empty', () => {
    const result = getPagination({});
    expect(result.page).toBe(1);
    expect(result.limit).toBe(20);
    expect(result.offset).toBe(0);
  });

  it('enforces a maximum limit of 100', () => {
    const result = getPagination({ limit: '999' });
    expect(result.limit).toBe(100);
  });
});

describe('getPaginationMeta', () => {
  it('computes totalPages and hasNext correctly', () => {
    const meta = getPaginationMeta(95, 1, 20);
    expect(meta.totalPages).toBe(5);
    expect(meta.hasNext).toBe(true);
    expect(meta.hasPrev).toBe(false);
  });

  it('sets hasPrev to true when past the first page', () => {
    const meta = getPaginationMeta(95, 3, 20);
    expect(meta.hasPrev).toBe(true);
  });
});
