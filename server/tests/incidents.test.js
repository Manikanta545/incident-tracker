const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const Incident = require('../src/models/Incident');

let mongod;
const valid = { title: 'API latency spike', service: 'payments-api', severity: 'high' };

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});
afterEach(async () => {
  await Incident.deleteMany({});
});

describe('POST /api/incidents', () => {
  it('creates an incident with defaults', async () => {
    const res = await request(app).post('/api/incidents').send(valid);
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('open');
    expect(await Incident.countDocuments()).toBe(1);
  });

  it('defaults optional fields when omitted', async () => {
    const res = await request(app).post('/api/incidents').send({
      title: valid.title,
      service: valid.service,
    });
    expect(res.status).toBe(201);
    expect(res.body.severity).toBe('medium');
    expect(res.body.description).toBe('');
    expect(res.body.resolvedAt).toBeNull();
  });

  it('rejects an empty body without creating an incident', async () => {
    const res = await request(app).post('/api/incidents').send({});
    expect(res.status).toBe(400);
    expect(res.body.details.length).toBeGreaterThanOrEqual(2);
    expect(await Incident.countDocuments()).toBe(0);
  });

  it('rejects missing required fields with 400 and details', async () => {
    const res = await request(app).post('/api/incidents').send({ title: 'ab' });
    expect(res.status).toBe(400);
    expect(res.body.details.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects titles longer than 120 characters', async () => {
    const res = await request(app).post('/api/incidents').send({ ...valid, title: 'a'.repeat(121) });
    expect(res.status).toBe(400);
  });

  it('rejects invalid severity', async () => {
    const res = await request(app).post('/api/incidents').send({ ...valid, severity: 'urgent' });
    expect(res.status).toBe(400);
  });

  it('ignores non-whitelisted fields', async () => {
    const res = await request(app).post('/api/incidents').send({ ...valid, resolvedAt: '2020-01-01' });
    expect(res.body.resolvedAt).toBeNull();
  });
});

describe('GET /api/incidents/:id', () => {
  it('returns an existing incident', async () => {
    const incident = await Incident.create(valid);
    const res = await request(app).get(`/api/incidents/${incident._id}`);
    expect(res.status).toBe(200);
    expect(res.body._id).toBe(String(incident._id));
    expect(res.body.title).toBe(valid.title);
  });

  it('returns 404 for a valid but unknown id', async () => {
    const missing = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/api/incidents/${missing}`);
    expect(res.status).toBe(404);
  });
});

describe('GET /api/incidents', () => {
  it('filters by status, severity and search text', async () => {
    await Incident.create([
      { ...valid },
      { title: 'DB failover', service: 'orders-db', severity: 'critical', status: 'investigating' },
    ]);
    expect((await request(app).get('/api/incidents?status=investigating')).body).toHaveLength(1);
    expect((await request(app).get('/api/incidents?severity=high')).body).toHaveLength(1);
    expect((await request(app).get('/api/incidents?q=orders')).body).toHaveLength(1);
    expect((await request(app).get('/api/incidents')).body).toHaveLength(2);
  });

  it('treats regex characters in search literally', async () => {
    await Incident.create(valid);
    const res = await request(app).get('/api/incidents?q=.*');
    expect(res.body).toHaveLength(0);
  });
});

describe('PUT /api/incidents/:id', () => {
  it('sets resolvedAt when resolved and clears it when reopened', async () => {
    const { _id } = await Incident.create(valid);
    const resolved = await request(app).put(`/api/incidents/${_id}`).send({ status: 'resolved' });
    expect(resolved.body.resolvedAt).not.toBeNull();
    const reopened = await request(app).put(`/api/incidents/${_id}`).send({ status: 'open' });
    expect(reopened.body.resolvedAt).toBeNull();
  });

  it('rejects an invalid status and leaves the incident unchanged', async () => {
    const incident = await Incident.create(valid);
    const res = await request(app).put(`/api/incidents/${incident._id}`).send({ status: 'closed' });
    expect(res.status).toBe(400);
    const stored = await Incident.findById(incident._id);
    expect(stored.status).toBe('open');
    expect(stored.resolvedAt).toBeNull();
  });

  it('ignores client-supplied resolvedAt updates', async () => {
    const incident = await Incident.create(valid);
    const res = await request(app)
      .put(`/api/incidents/${incident._id}`)
      .send({ resolvedAt: '2020-01-01T00:00:00.000Z' });
    expect(res.status).toBe(200);
    expect(res.body.resolvedAt).toBeNull();
  });

  it('returns 404 for unknown id and 400 for malformed id', async () => {
    const missing = new mongoose.Types.ObjectId();
    expect((await request(app).put(`/api/incidents/${missing}`).send({ status: 'open' })).status).toBe(404);
    expect((await request(app).put('/api/incidents/not-an-id').send({})).status).toBe(400);
  });
});

describe('DELETE /api/incidents/:id', () => {
  it('deletes an incident', async () => {
    const { _id } = await Incident.create(valid);
    expect((await request(app).delete(`/api/incidents/${_id}`)).status).toBe(204);
    expect(await Incident.countDocuments()).toBe(0);
  });

  it('returns 404 for a valid but unknown id', async () => {
    const missing = new mongoose.Types.ObjectId();
    expect((await request(app).delete(`/api/incidents/${missing}`)).status).toBe(404);
  });
});

describe('GET /api/incidents/stats', () => {
  it('returns empty counts when there are no incidents', async () => {
    const res = await request(app).get('/api/incidents/stats');
    expect(res.body).toEqual({ byStatus: {}, bySeverity: {} });
  });

  it('returns grouped counts', async () => {
    await Incident.create([valid, { ...valid, status: 'resolved' }]);
    const res = await request(app).get('/api/incidents/stats');
    expect(res.body.byStatus).toEqual({ open: 1, resolved: 1 });
    expect(res.body.bySeverity).toEqual({ high: 2 });
  });
});

describe('misc', () => {
  it('returns 400 on malformed JSON and 404 on unknown route', async () => {
    const bad = await request(app).post('/api/incidents').set('Content-Type', 'application/json').send('{bad');
    expect(bad.status).toBe(400);
    expect((await request(app).get('/api/nope')).status).toBe(404);
  });
});
