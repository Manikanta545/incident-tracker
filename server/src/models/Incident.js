const mongoose = require('mongoose');

const SEVERITIES = ['low', 'medium', 'high', 'critical'];
const STATUSES = ['open', 'investigating', 'resolved'];

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    service: {
      type: String,
      required: [true, 'Affected service is required'],
      trim: true,
      maxlength: [60, 'Service name cannot exceed 60 characters'],
    },
    severity: {
      type: String,
      enum: { values: SEVERITIES, message: 'Severity must be one of: ' + SEVERITIES.join(', ') },
      default: 'medium',
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Status must be one of: ' + STATUSES.join(', ') },
      default: 'open',
    },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Keep resolvedAt consistent with status (runs on save and on findOneAndUpdate)
incidentSchema.pre('save', function (next) {
  if (this.isModified('status')) {
    this.resolvedAt = this.status === 'resolved' ? new Date() : null;
  }
  next();
});

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });

module.exports = mongoose.model('Incident', incidentSchema);
module.exports.SEVERITIES = SEVERITIES;
module.exports.STATUSES = STATUSES;
