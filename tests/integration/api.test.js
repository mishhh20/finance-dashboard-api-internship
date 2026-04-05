const request = require('supertest');
const app = require('../../src/app');
const { Role, User } = require('../../src/models');

// Unique emails per run to avoid conflicts with existing data
const ts           = Date.now();
const viewerEmail  = `viewer_${ts}@example.com`;
const analystEmail = `analyst_${ts}@example.com`;
const password     = 'Test1234';

let viewerToken;
let analystToken;
let createdRecordId;

// Seed: register and promote an analyst before tests begin
beforeAll(async () => {
  await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'Analyst User', email: analystEmail, password });

  const analystRole = await Role.findOne({ where: { name: 'analyst' } });
  await User.update({ role_id: analystRole.id }, { where: { email: analystEmail } });

  const loginRes = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: analystEmail, password });
  analystToken = loginRes.body.data.token;
});

// ── Auth ──────────────────────────────────────────────────────
describe('Auth endpoints', () => {
  it('POST /register — creates a new viewer account', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Integration User', email: viewerEmail, password });

    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe('success');
    expect(res.body.data.email).toBe(viewerEmail);
    expect(res.body.data.role).toBe('viewer');
  });

  it('POST /register — rejects a duplicate email with 409', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Duplicate', email: viewerEmail, password });

    expect(res.statusCode).toBe(409);
  });

  it('POST /login — returns a JWT for valid credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: viewerEmail, password });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.token).toBeDefined();
    viewerToken = res.body.data.token;
  });

  it('POST /login — returns 401 for a wrong password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: viewerEmail, password: 'WrongPassword1' });

    expect(res.statusCode).toBe(401);
  });
});

// ── Records ───────────────────────────────────────────────────
describe('Records endpoints', () => {
  it('POST /records — viewer successfully creates a record', async () => {
    const res = await request(app)
      .post('/api/v1/records')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({
        type: 'income',
        amount: 3000,
        category: 'Freelance',
        description: 'Integration test record',
        record_date: '2026-01-15',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.amount).toBe(3000);
    createdRecordId = res.body.data.id;
  });

  it('POST /records — returns 400 for invalid payload', async () => {
    const res = await request(app)
      .post('/api/v1/records')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ type: 'invalid', amount: -100 });

    expect(res.statusCode).toBe(400);
  });

  it('POST /records — analyst is forbidden from creating records (403)', async () => {
    const res = await request(app)
      .post('/api/v1/records')
      .set('Authorization', `Bearer ${analystToken}`)
      .send({ type: 'income', amount: 1000, category: 'Test', record_date: '2026-01-15' });

    expect(res.statusCode).toBe(403);
  });

  it('GET /records — viewer receives a paginated list', async () => {
    const res = await request(app)
      .get('/api/v1/records')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.records)).toBe(true);
    expect(res.body.pagination).toBeDefined();
  });

  it('GET /records — analyst can read all records', async () => {
    const res = await request(app)
      .get('/api/v1/records')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.records)).toBe(true);
  });

  it('GET /records — returns 401 when no token is provided', async () => {
    const res = await request(app).get('/api/v1/records');
    expect(res.statusCode).toBe(401);
  });

  it('DELETE /records/:id — soft-deletes the record', async () => {
    const res = await request(app)
      .delete(`/api/v1/records/${createdRecordId}`)
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe('Record deleted.');
  });
});

// ── Dashboard ─────────────────────────────────────────────────
describe('Dashboard endpoints', () => {
  it('GET /dashboard/summary — analyst receives aggregated totals', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveProperty('total_income');
    expect(res.body.data).toHaveProperty('total_expense');
    expect(res.body.data).toHaveProperty('net_balance');
  });

  it('GET /dashboard/summary — viewer is denied access (403)', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.statusCode).toBe(403);
  });

  it('GET /dashboard/trends — analyst receives data for all 12 months', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard/trends')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(12);
  });

  it('GET /dashboard/categories — analyst receives a category breakdown', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard/categories')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
