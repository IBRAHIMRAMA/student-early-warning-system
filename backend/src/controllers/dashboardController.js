const Student = require('../models/Student');
const PredictionLog = require('../models/PredictionLog');

/**
 * GET /api/v1/dashboard/stats
 * Aggregate live advisor dashboard metrics from MongoDB.
 */
async function getDashboardStats(req, res, next) {
  try {
    const [
      summaryResult,
      topRiskFactors,
      studentsRequiringAttention,
      recentPredictions,
    ] = await Promise.all([
      Student.aggregate([
        {
          $group: {
            _id: null,
            total_students: { $sum: 1 },
            at_risk_count: {
              $sum: { $cond: [{ $eq: ['$is_at_risk', true] }, 1, 0] },
            },
            safe_count: {
              $sum: { $cond: [{ $eq: ['$is_at_risk', false] }, 1, 0] },
            },
            average_score: { $avg: '$avg_score' },
          },
        },
      ]),
      Student.aggregate([
        { $match: { is_at_risk: true } },
        { $unwind: '$key_factors' },
        { $group: { _id: '$key_factors', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 6 },
        { $project: { _id: 0, factor: '$_id', count: 1 } },
      ]),
      Student.find({ is_at_risk: true })
        .sort({ risk_probability: -1, avg_score: 1 })
        .limit(5)
        .select(
          'student_id name avg_score risk_probability risk_level is_at_risk key_factors recommendations'
        )
        .lean(),
      PredictionLog.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const summary = summaryResult[0] || {
      total_students: 0,
      at_risk_count: 0,
      safe_count: 0,
      average_score: 0,
    };

    const totalStudents = summary.total_students;
    const riskRatio =
      totalStudents > 0
        ? Number((summary.at_risk_count / totalStudents).toFixed(4))
        : 0;
    const averageScore =
      summary.average_score !== null && summary.average_score !== undefined
        ? Number(summary.average_score.toFixed(2))
        : 0;

    res.status(200).json({
      total_students: totalStudents,
      at_risk_count: summary.at_risk_count,
      safe_count: summary.safe_count,
      risk_ratio: riskRatio,
      average_score: averageScore,
      top_risk_factors: topRiskFactors,
      students_requiring_attention: studentsRequiringAttention,
      recent_predictions: recentPredictions,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getDashboardStats };
