const mongoose = require('mongoose');

const interventionSchema = new mongoose.Schema({
  note: {
    type: String,
    required: true,
    trim: true,
  },
  actionType: {
    type: String,
    required: true,
    trim: true,
  },
  status: {
    type: String,
    enum: ['Pending', 'Completed'],
    default: 'Pending',
  },
  advisorName: {
    type: String,
    required: true,
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const studentSchema = new mongoose.Schema(
  {
    student_id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    gender: {
      type: String,
      required: true,
      trim: true,
    },
    age_band: {
      type: String,
      required: true,
      trim: true,
    },
    highest_education: {
      type: String,
      required: true,
      trim: true,
    },
    region: {
      type: String,
      required: true,
      default: 'East Anglian Region',
      trim: true,
    },
    imd_band: {
      type: String,
      required: true,
      default: '20-30%',
      trim: true,
    },
    disability: {
      type: String,
      required: true,
      trim: true,
    },
    studied_credits: {
      type: Number,
      required: true,
    },
    num_of_prev_attempts: {
      type: Number,
      required: true,
    },
    avg_score: {
      type: Number,
      required: true,
    },
    min_score: {
      type: Number,
      required: true,
    },
    max_score: {
      type: Number,
      required: true,
    },
    num_assessments: {
      type: Number,
      required: true,
    },
    avg_submission_delay: {
      type: Number,
      required: true,
    },
    assessment_history: {
      type: [Number],
      default: [],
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
    interventions: {
      type: [interventionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

studentSchema.index({ is_at_risk: 1, risk_probability: -1 });
studentSchema.index({ risk_level: 1 });
studentSchema.index({ age_band: 1, highest_education: 1 });

module.exports = mongoose.model('Student', studentSchema);
