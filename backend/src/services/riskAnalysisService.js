/**
 * Classify risk level from predicted probability of class 1.
 * Low: < 0.4, Moderate: 0.4 - 0.7, High: > 0.7
 */
function classifyRiskLevel(riskProbability) {
  if (riskProbability > 0.7) {
    return 'High';
  }
  if (riskProbability >= 0.4) {
    return 'Moderate';
  }
  return 'Low';
}

/**
 * Derive explainable key factors and advisor recommendations from student features.
 */
function analyzeStudentRisk(features, riskProbability, isAtRisk) {
  const riskLevel = classifyRiskLevel(riskProbability);
  const keyFactors = [];
  const recommendations = [];

  if (features.avg_score < 50) {
    keyFactors.push('Critically low average assessment score');
    recommendations.push('Schedule immediate 1-on-1 academic coaching and tutoring');
  } else if (features.avg_score < 65) {
    keyFactors.push('Below-target average assessment score');
    recommendations.push('Enroll student in weekly peer study groups or subject workshops');
  }

  if (features.min_score < 40) {
    keyFactors.push('Severe performance dip in at least one assessment');
    recommendations.push('Review the lowest-scoring assessment to identify foundational gaps');
  }

  if (features.avg_submission_delay > 3) {
    keyFactors.push('Frequent late assignment submissions');
    recommendations.push('Set up structured weekly submission milestones and deadline reminders');
  } else if (features.avg_submission_delay > 0) {
    keyFactors.push('Mild submission delays observed');
    recommendations.push('Share time-management and study-planning resources');
  }

  if (features.num_of_prev_attempts >= 2) {
    keyFactors.push('Multiple previous module attempts');
    recommendations.push('Evaluate module pacing and consider reduced credit load next term');
  } else if (features.num_of_prev_attempts === 1) {
    keyFactors.push('Prior unsuccessful module attempt');
    recommendations.push('Monitor early coursework progress closely during the first half of term');
  }

  if (features.num_assessments <= 2) {
    keyFactors.push('Low number of completed assessments');
    recommendations.push('Follow up on missing coursework and confirm platform engagement');
  }

  if (features.studied_credits >= 120 && features.avg_score < 70) {
    keyFactors.push('High credit workload paired with moderate/low scores');
    recommendations.push('Discuss workload balance and study prioritization with the student');
  }

  if (features.disability === 'Y') {
    keyFactors.push('Declared disability requiring proactive support check');
    recommendations.push('Verify accessibility accommodations and exam support are active');
  }

  if (keyFactors.length === 0) {
    if (isAtRisk || riskLevel !== 'Low') {
      keyFactors.push('Combined demographic and engagement risk signals');
      recommendations.push('Conduct a brief advisor check-in to confirm ongoing engagement');
    } else {
      keyFactors.push('Consistent assessment scores above passing threshold');
      if (features.avg_submission_delay <= 0) {
        keyFactors.push('On-time or early assignment submissions');
      }
      recommendations.push('Maintain current study schedule and encourage continued engagement');
    }
  }

  if (riskLevel === 'High' && !recommendations.includes('Schedule immediate 1-on-1 academic coaching and tutoring')) {
    recommendations.unshift('Prioritize urgent advisor outreach within 48 hours');
  }

  return {
    risk_level: riskLevel,
    key_factors: keyFactors,
    recommendations,
  };
}

module.exports = {
  classifyRiskLevel,
  analyzeStudentRisk,
};
