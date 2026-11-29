const Student = require('../models/Student');
const PredictionLog = require('../models/PredictionLog');
const { predictRisk } = require('../services/mlService');
const { analyzeStudentRisk } = require('../services/riskAnalysisService');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Generate a realistic assessment_history array seeded around avg_score.
 */
function generateAssessmentHistory(avgScore, numAssessments, minScore, maxScore) {
  const count = Math.max(1, numAssessments || 3);
  const scores = [];
  const range = Math.max(1, maxScore - minScore);

  for (let i = 0; i < count; i++) {
    // Jitter each score within the declared range, anchored near avgScore
    const jitter = (Math.random() - 0.5) * range * 0.6;
    const score = Math.min(maxScore, Math.max(minScore, Math.round(avgScore + jitter)));
    scores.push(score);
  }

  return scores;
}

/**
 * Derive the next sequential student ID (e.g. STU-1026) based on current collection count.
 */
async function generateNextStudentId() {
  // Try to find the highest numeric suffix in existing IDs
  const lastStudent = await Student.findOne({ student_id: /^STU-\d+$/ })
    .sort({ student_id: -1 })
    .select('student_id')
    .lean();

  if (lastStudent) {
    const match = lastStudent.student_id.match(/^STU-(\d+)$/);
    if (match) {
      return `STU-${parseInt(match[1], 10) + 1}`;
    }
  }

  // Fall back to count-based ID
  const count = await Student.countDocuments();
  return `STU-${1001 + count}`;
}

/**
 * POST /api/v1/predict
 * Run ML prediction, derive risk level & recommendations, upsert the Student record
 * (auto-generating ID and name if not supplied), log the result, and return all fields.
 */
async function createPrediction(req, res, next) {
  try {
    const mlFeatures = req.mlFeatures;
    let studentId = req.studentId;
    const studentName = req.studentName;

    // Auto-generate a sequential ID if none was provided
    if (!studentId) {
      studentId = await generateNextStudentId();
    }

    const { prediction, risk_probability: riskProbability } = await predictRisk(mlFeatures);
    const isAtRisk = prediction === 1;
    const analysis = analyzeStudentRisk(mlFeatures, riskProbability, isAtRisk);

    // Generate a realistic assessment history if none exists
    const assessmentHistory = generateAssessmentHistory(
      mlFeatures.avg_score,
      mlFeatures.num_assessments,
      mlFeatures.min_score,
      mlFeatures.max_score
    );

    const resolvedName = studentName || `Student ${studentId}`;

    // Upsert — creates the student record if it doesn't exist, updates it if it does
    const savedStudent = await Student.findOneAndUpdate(
      { student_id: studentId },
      {
        $set: {
          ...mlFeatures,
          is_at_risk: isAtRisk,
          risk_probability: riskProbability,
          risk_level: analysis.risk_level,
          key_factors: analysis.key_factors,
          recommendations: analysis.recommendations,
        },
        $setOnInsert: {
          student_id: studentId,
          name: resolvedName,
          assessment_history: assessmentHistory,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // If the student already existed and had no name or history yet, patch them
    if (savedStudent && (!savedStudent.name || savedStudent.name === `Student ${studentId}`)) {
      if (studentName) {
        await Student.updateOne({ student_id: studentId }, { $set: { name: studentName } });
        savedStudent.name = studentName;
      }
    }
    if (savedStudent && (!savedStudent.assessment_history || savedStudent.assessment_history.length === 0)) {
      await Student.updateOne({ student_id: studentId }, { $set: { assessment_history: assessmentHistory } });
      savedStudent.assessment_history = assessmentHistory;
    }

    const logDoc = await PredictionLog.create({
      student_id: studentId,
      input_features: mlFeatures,
      is_at_risk: isAtRisk,
      risk_probability: riskProbability,
      risk_level: analysis.risk_level,
      key_factors: analysis.key_factors,
      recommendations: analysis.recommendations,
    });

    return res.status(200).json({
      prediction_log_id: logDoc._id,
      student_id: studentId,
      student_name: savedStudent.name,
      student_updated: true,
      student: savedStudent,
      input_features: mlFeatures,
      prediction,
      is_at_risk: isAtRisk,
      risk_probability: riskProbability,
      risk_level: analysis.risk_level,
      key_factors: analysis.key_factors,
      recommendations: analysis.recommendations,
      createdAt: logDoc.createdAt,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/v1/predictions
 * Return paginated prediction logs sorted newest first with optional search and risk_level filters.
 */
async function listPredictions(req, res, next) {
  try {
    const {
      search,
      risk_level: riskLevel,
      page = 1,
      limit = 10,
    } = req.query;

    const query = {};

    if (search && String(search).trim().length > 0) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      query.$or = [
        { student_id: regex },
        { risk_level: regex },
        { key_factors: regex },
        { 'input_features.region': regex },
        { 'input_features.highest_education': regex },
      ];
    }

    if (riskLevel && String(riskLevel).trim() !== '') {
      const normalized = String(riskLevel).trim().toLowerCase();
      if (normalized === 'low') {
        query.risk_level = 'Low';
      } else if (normalized === 'moderate') {
        query.risk_level = 'Moderate';
      } else if (normalized === 'high') {
        query.risk_level = 'High';
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [predictions, total] = await Promise.all([
      PredictionLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      PredictionLog.countDocuments(query),
    ]);

    res.status(200).json({
      data: predictions,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        total_pages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createPrediction,
  listPredictions,
};
