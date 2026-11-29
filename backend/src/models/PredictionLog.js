const mongoose = require('mongoose');

const predictionLogSchema = new mongoose.Schema(
  {
    student_id: {
      type: String,
      trim: true,
      default: null,
    },
    input_features: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    is_at_risk: {
      type: Boolean,
      required: true,
    },
    risk_probability: {
      type: Number,
      required: true,
    },
    risk_level: {
      type: String,
      enum: ['Low', 'Moderate', 'High'],
      required: true,
    },
    key_factors: {
      type: [String],
      default: [],
    },
    recommendations: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

predictionLogSchema.index({ createdAt: -1 });
predictionLogSchema.index({ risk_level: 1 });
predictionLogSchema.index({ student_id: 1 });

module.exports = mongoose.model('PredictionLog', predictionLogSchema);
