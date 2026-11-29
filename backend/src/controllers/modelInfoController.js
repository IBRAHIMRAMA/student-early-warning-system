/**
 * GET /api/v1/model-info
 * Return trained Random Forest OULAD model metadata and evaluation metrics.
 */
function getModelInfo(req, res) {
  res.status(200).json({
    model_name: 'StudentRisk Early Warning Classifier',
    algorithm: 'Random Forest Classifier',
    dataset: 'Open University Learning Analytics Dataset (OULAD)',
    target: 'is_at_risk (0 = Safe, 1 = At-Risk)',
    metrics: {
      accuracy: 0.8526,
      recall: 0.8312,
      precision: 0.8952,
      f1_score: 0.862,
      accuracy_percentage: '85.26%',
      recall_percentage: '83.12%',
      precision_percentage: '89.52%',
      f1_percentage: '86.20%',
    },
    risk_thresholds: {
      Low: '< 0.40',
      Moderate: '0.40 - 0.70',
      High: '> 0.70',
    },
    features: {
      numerical: [
        'num_of_prev_attempts',
        'studied_credits',
        'avg_score',
        'min_score',
        'max_score',
        'num_assessments',
        'avg_submission_delay',
      ],
      categorical: [
        'gender',
        'region',
        'highest_education',
        'imd_band',
        'age_band',
        'disability',
      ],
    },
  });
}

module.exports = { getModelInfo };
