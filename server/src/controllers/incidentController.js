const Incident = require('../models/Incident');
const { HttpError } = require('../middleware/errorHandler');

// Wraps async handlers so rejected promises reach the error middleware
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Only these fields may be set by clients (prevents mass-assignment of resolvedAt etc.)
const pick = (body) => {
  const out = {};
  ['title', 'description', 'service', 'severity', 'status'].forEach((k) => {
    if (body[k] !== undefined) out[k] = body[k];
  });
  return out;
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.list = wrap(async (req, res) => {
  const { status, severity, q } = req.query;
  const filter = {};
  if (status) filter.status = String(status);
  if (severity) filter.severity = String(severity);
  if (q) {
    const rx = new RegExp(escapeRegex(String(q)), 'i');
    filter.$or = [{ title: rx }, { service: rx }];
  }
  const incidents = await Incident.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json(incidents);
});

exports.stats = wrap(async (req, res) => {
  const [byStatus, bySeverity] = await Promise.all([
    Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Incident.aggregate([{ $group: { _id: '$severity', count: { $sum: 1 } } }]),
  ]);
  const toMap = (rows) => rows.reduce((acc, r) => ({ ...acc, [r._id]: r.count }), {});
  res.json({ byStatus: toMap(byStatus), bySeverity: toMap(bySeverity) });
});

exports.getOne = wrap(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new HttpError(404, 'Incident not found');
  res.json(incident);
});

exports.create = wrap(async (req, res) => {
  const incident = await Incident.create(pick(req.body));
  res.status(201).json(incident);
});

exports.update = wrap(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new HttpError(404, 'Incident not found');
  incident.set(pick(req.body));
  await incident.save(); // runs validators + pre-save hook
  res.json(incident);
});

exports.remove = wrap(async (req, res) => {
  const incident = await Incident.findByIdAndDelete(req.params.id);
  if (!incident) throw new HttpError(404, 'Incident not found');
  res.status(204).end();
});
