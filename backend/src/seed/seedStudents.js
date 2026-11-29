const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Student = require('../models/Student');
const PredictionLog = require('../models/PredictionLog');
const User = require('../models/User');
const { analyzeStudentRisk } = require('../services/riskAnalysisService');

const DEFAULT_USERS = [
  {
    name: 'Dr. Ebrahim Ramadan',
    email: 'advisor@university.edu',
    password: 'Advisor@2026',
    role: 'advisor',
    department: 'Computer Science',
  },
  {
    name: 'System Admin',
    email: 'admin@university.edu',
    password: 'Admin@2026',
    role: 'admin',
    department: 'Academic Affairs',
  },
];

const SEED_PROFILES = [
  {
    student_id: 'STU-1001',
    name: 'Amina Hassan',
    gender: 'F',
    age_band: '0-35',
    highest_education: 'A Level or Equivalent',
    region: 'East Anglian Region',
    imd_band: '20-30%',
    disability: 'N',
    studied_credits: 60,
    num_of_prev_attempts: 0,
    assessment_history: [82, 85, 88, 91, 84],
    avg_submission_delay: -1.5,
    is_at_risk: false,
    risk_probability: 0.14,
  },
  {
    student_id: 'STU-1002',
    name: 'Liam OConnor',
    gender: 'M',
    age_band: '0-35',
    highest_education: 'Lower Than A Level',
    region: 'London Region',
    imd_band: '10-20%',
    disability: 'N',
    studied_credits: 120,
    num_of_prev_attempts: 2,
    assessment_history: [38, 42, 35],
    avg_submission_delay: 6.4,
    is_at_risk: true,
    risk_probability: 0.88,
  },
  {
    student_id: 'STU-1003',
    name: 'Sophia Patel',
    gender: 'F',
    age_band: '35-55',
    highest_education: 'HE Qualification',
    region: 'North Western Region',
    imd_band: '50-60%',
    disability: 'N',
    studied_credits: 60,
    num_of_prev_attempts: 0,
    assessment_history: [76, 80, 79, 83, 81, 85],
    avg_submission_delay: -2.0,
    is_at_risk: false,
    risk_probability: 0.11,
  },
  {
    student_id: 'STU-1004',
    name: 'Noah Williams',
    gender: 'M',
    age_band: '0-35',
    highest_education: 'A Level or Equivalent',
    region: 'South Region',
    imd_band: '0-10%',
    disability: 'Y',
    studied_credits: 120,
    num_of_prev_attempts: 1,
    assessment_history: [45, 51, 39],
    avg_submission_delay: 5.2,
    is_at_risk: true,
    risk_probability: 0.81,
  },
  {
    student_id: 'STU-1005',
    name: 'Chloe Bennett',
    gender: 'F',
    age_band: '0-35',
    highest_education: 'A Level or Equivalent',
    region: 'West Midlands Region',
    imd_band: '30-40%',
    disability: 'N',
    studied_credits: 90,
    num_of_prev_attempts: 1,
    assessment_history: [58, 62, 55, 60],
    avg_submission_delay: 2.3,
    is_at_risk: true,
    risk_probability: 0.58,
  },
  {
    student_id: 'STU-1006',
    name: 'Omar Farooq',
    gender: 'M',
    age_band: '35-55',
    highest_education: 'HE Qualification',
    region: 'Scotland',
    imd_band: '60-70%',
    disability: 'N',
    studied_credits: 60,
    num_of_prev_attempts: 0,
    assessment_history: [88, 92, 90, 94],
    avg_submission_delay: -3.1,
    is_at_risk: false,
    risk_probability: 0.08,
  },
  {
    student_id: 'STU-1007',
    name: 'Hannah Brooks',
    gender: 'F',
    age_band: '0-35',
    highest_education: 'No Formal quals',
    region: 'Yorkshire Region',
    imd_band: '0-10%',
    disability: 'Y',
    studied_credits: 90,
    num_of_prev_attempts: 2,
    assessment_history: [34, 41],
    avg_submission_delay: 7.5,
    is_at_risk: true,
    risk_probability: 0.92,
  },
  {
    student_id: 'STU-1008',
    name: 'Ethan Brooks',
    gender: 'M',
    age_band: '0-35',
    highest_education: 'A Level or Equivalent',
    region: 'East Midlands Region',
    imd_band: '40-50%',
    disability: 'N',
    studied_credits: 60,
    num_of_prev_attempts: 0,
    assessment_history: [71, 74, 70, 77, 75],
    avg_submission_delay: -0.5,
    is_at_risk: false,
    risk_probability: 0.22,
  },
  {
    student_id: 'STU-1009',
    name: 'Maya Lin',
    gender: 'F',
    age_band: '35-55',
    highest_education: 'Post Graduate Qualification',
    region: 'South East Region',
    imd_band: '70-80%',
    disability: 'N',
    studied_credits: 60,
    num_of_prev_attempts: 0,
    assessment_history: [91, 95, 89, 93, 96],
    avg_submission_delay: -2.8,
    is_at_risk: false,
    risk_probability: 0.07,
  },
  {
    student_id: 'STU-1010',
    name: 'Daniel Hughes',
    gender: 'M',
    age_band: '0-35',
    highest_education: 'Lower Than A Level',
    region: 'Wales',
    imd_band: '10-20%',
    disability: 'N',
    studied_credits: 120,
    num_of_prev_attempts: 1,
    assessment_history: [52, 48, 56, 49],
    avg_submission_delay: 4.1,
    is_at_risk: true,
    risk_probability: 0.74,
  },
  {
    student_id: 'STU-1011',
    name: 'Zara Ahmed',
    gender: 'F',
    age_band: '0-35',
    highest_education: 'HE Qualification',
    region: 'London Region',
    imd_band: '30-40%',
    disability: 'N',
    studied_credits: 60,
    num_of_prev_attempts: 0,
    assessment_history: [67, 72, 69, 74],
    avg_submission_delay: 0.4,
    is_at_risk: false,
    risk_probability: 0.29,
  },
  {
    student_id: 'STU-1012',
    name: 'Lucas Wright',
    gender: 'M',
    age_band: '35-55',
    highest_education: 'A Level or Equivalent',
    region: 'South West Region',
    imd_band: '20-30%',
    disability: 'Y',
    studied_credits: 90,
    num_of_prev_attempts: 1,
    assessment_history: [55, 59, 61, 52],
    avg_submission_delay: 2.9,
    is_at_risk: true,
    risk_probability: 0.63,
  },
  {
    student_id: 'STU-1013',
    name: 'Grace Evans',
    gender: 'F',
    age_band: '55<=',
    highest_education: 'HE Qualification',
    region: 'South East Region',
    imd_band: '80-90%',
    disability: 'N',
    studied_credits: 30,
    num_of_prev_attempts: 0,
    assessment_history: [84, 86, 89, 87],
    avg_submission_delay: -4.0,
    is_at_risk: false,
    risk_probability: 0.12,
  },
  {
    student_id: 'STU-1014',
    name: 'Kieran Murphy',
    gender: 'M',
    age_band: '0-35',
    highest_education: 'Lower Than A Level',
    region: 'Ireland',
    imd_band: '10-20%',
    disability: 'N',
    studied_credits: 120,
    num_of_prev_attempts: 2,
    assessment_history: [40, 36],
    avg_submission_delay: 6.8,
    is_at_risk: true,
    risk_probability: 0.89,
  },
  {
    student_id: 'STU-1015',
    name: 'Nadia Al-Mansoor',
    gender: 'F',
    age_band: '0-35',
    highest_education: 'A Level or Equivalent',
    region: 'East Anglian Region',
    imd_band: '50-60%',
    disability: 'N',
    studied_credits: 60,
    num_of_prev_attempts: 0,
    assessment_history: [78, 81, 84, 80, 86],
    avg_submission_delay: -1.2,
    is_at_risk: false,
    risk_probability: 0.16,
  },
  {
    student_id: 'STU-1016',
    name: 'Oliver Grant',
    gender: 'M',
    age_band: '35-55',
    highest_education: 'A Level or Equivalent',
    region: 'North Region',
    imd_band: '20-30%',
    disability: 'N',
    studied_credits: 90,
    num_of_prev_attempts: 0,
    assessment_history: [61, 64, 58, 63],
    avg_submission_delay: 1.8,
    is_at_risk: true,
    risk_probability: 0.49,
  },
  {
    student_id: 'STU-1017',
    name: 'Isabella Rossi',
    gender: 'F',
    age_band: '0-35',
    highest_education: 'HE Qualification',
    region: 'London Region',
    imd_band: '60-70%',
    disability: 'N',
    studied_credits: 60,
    num_of_prev_attempts: 0,
    assessment_history: [75, 79, 82, 84],
    avg_submission_delay: -0.9,
    is_at_risk: false,
    risk_probability: 0.19,
  },
  {
    student_id: 'STU-1018',
    name: 'Samuel Carter',
    gender: 'M',
    age_band: '0-35',
    highest_education: 'No Formal quals',
    region: 'West Midlands Region',
    imd_band: '0-10%',
    disability: 'Y',
    studied_credits: 120,
    num_of_prev_attempts: 1,
    assessment_history: [44, 47, 38],
    avg_submission_delay: 5.7,
    is_at_risk: true,
    risk_probability: 0.85,
  },
  {
    student_id: 'STU-1019',
    name: 'Freya Lindqvist',
    gender: 'F',
    age_band: '35-55',
    highest_education: 'HE Qualification',
    region: 'Scotland',
    imd_band: '70-80%',
    disability: 'N',
    studied_credits: 60,
    num_of_prev_attempts: 0,
    assessment_history: [86, 88, 91, 89, 92],
    avg_submission_delay: -2.4,
    is_at_risk: false,
    risk_probability: 0.09,
  },
  {
    student_id: 'STU-1020',
    name: 'Tariq Mahmood',
    gender: 'M',
    age_band: '0-35',
    highest_education: 'A Level or Equivalent',
    region: 'North Western Region',
    imd_band: '30-40%',
    disability: 'N',
    studied_credits: 90,
    num_of_prev_attempts: 1,
    assessment_history: [57, 60, 54, 62],
    avg_submission_delay: 3.4,
    is_at_risk: true,
    risk_probability: 0.64,
  },
  {
    student_id: 'STU-1021',
    name: 'Elena Georgiou',
    gender: 'F',
    age_band: '0-35',
    highest_education: 'HE Qualification',
    region: 'South Region',
    imd_band: '40-50%',
    disability: 'N',
    studied_credits: 60,
    num_of_prev_attempts: 0,
    assessment_history: [72, 75, 73, 78, 76],
    avg_submission_delay: -0.7,
    is_at_risk: false,
    risk_probability: 0.21,
  },
  {
    student_id: 'STU-1022',
    name: 'Callum Reid',
    gender: 'M',
    age_band: '55<=',
    highest_education: 'Lower Than A Level',
    region: 'Scotland',
    imd_band: '20-30%',
    disability: 'Y',
    studied_credits: 60,
    num_of_prev_attempts: 1,
    assessment_history: [49, 53, 46],
    avg_submission_delay: 3.9,
    is_at_risk: true,
    risk_probability: 0.72,
  },
  {
    student_id: 'STU-1023',
    name: 'Hannah Nguyen',
    gender: 'F',
    age_band: '0-35',
    highest_education: 'A Level or Equivalent',
    region: 'East Midlands Region',
    imd_band: '50-60%',
    disability: 'N',
    studied_credits: 60,
    num_of_prev_attempts: 0,
    assessment_history: [79, 83, 81, 85],
    avg_submission_delay: -1.8,
    is_at_risk: false,
    risk_probability: 0.15,
  },
  {
    student_id: 'STU-1024',
    name: 'Benicio Morales',
    gender: 'M',
    age_band: '35-55',
    highest_education: 'A Level or Equivalent',
    region: 'Yorkshire Region',
    imd_band: '10-20%',
    disability: 'N',
    studied_credits: 120,
    num_of_prev_attempts: 0,
    assessment_history: [63, 60, 66, 59],
    avg_submission_delay: 1.5,
    is_at_risk: false,
    risk_probability: 0.36,
  },
  {
    student_id: 'STU-1025',
    name: 'Rachel Turner',
    gender: 'F',
    age_band: '0-35',
    highest_education: 'Lower Than A Level',
    region: 'East Anglian Region',
    imd_band: '0-10%',
    disability: 'N',
    studied_credits: 90,
    num_of_prev_attempts: 2,
    assessment_history: [42, 46, 39],
    avg_submission_delay: 4.8,
    is_at_risk: true,
    risk_probability: 0.79,
  },
];

function buildSeedDocuments() {
  const now = Date.now();
  const students = [];
  const predictionLogs = [];

  SEED_PROFILES.forEach((profile, index) => {
    const scores = profile.assessment_history;
    const avgScore = Number(
      (scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(2)
    );
    const minScore = Math.min(...scores);
    const maxScore = Math.max(...scores);
    const numAssessments = scores.length;

    const mlFeatures = {
      num_of_prev_attempts: profile.num_of_prev_attempts,
      studied_credits: profile.studied_credits,
      avg_score: avgScore,
      min_score: minScore,
      max_score: maxScore,
      num_assessments: numAssessments,
      avg_submission_delay: profile.avg_submission_delay,
      gender: profile.gender,
      region: profile.region,
      highest_education: profile.highest_education,
      imd_band: profile.imd_band,
      age_band: profile.age_band,
      disability: profile.disability,
    };

    const analysis = analyzeStudentRisk(
      mlFeatures,
      profile.risk_probability,
      profile.is_at_risk
    );

    const createdAt = new Date(now - (SEED_PROFILES.length - index) * 3600 * 1000);

    students.push({
      student_id: profile.student_id,
      name: profile.name,
      ...mlFeatures,
      assessment_history: scores,
      is_at_risk: profile.is_at_risk,
      risk_probability: profile.risk_probability,
      risk_level: analysis.risk_level,
      key_factors: analysis.key_factors,
      recommendations: analysis.recommendations,
      createdAt,
      updatedAt: createdAt,
    });

    predictionLogs.push({
      student_id: profile.student_id,
      input_features: mlFeatures,
      is_at_risk: profile.is_at_risk,
      risk_probability: profile.risk_probability,
      risk_level: analysis.risk_level,
      key_factors: analysis.key_factors,
      recommendations: analysis.recommendations,
      createdAt,
      updatedAt: createdAt,
    });
  });

  return { students, predictionLogs };
}

async function seedDatabase() {
  try {
    await connectDB();

    const existingUsers = await User.countDocuments();
    if (existingUsers === 0) {
      for (const userData of DEFAULT_USERS) {
        await User.create(userData);
      }
      console.log(`Seeded ${DEFAULT_USERS.length} default user accounts successfully.`);
    } else {
      console.log(`Users already populated (${existingUsers} users). Skipping user seed.`);
    }

    const [existingStudents, existingLogs] = await Promise.all([
      Student.countDocuments(),
      PredictionLog.countDocuments(),
    ]);

    if (existingStudents > 0 || existingLogs > 0) {
      console.log(
        `Database already populated (${existingStudents} students, ${existingLogs} prediction logs). Skipping student seed.`
      );
      return;
    }

    const { students, predictionLogs } = buildSeedDocuments();
    await Student.insertMany(students);
    await PredictionLog.insertMany(predictionLogs);

    console.log(
      `Seeded ${students.length} students and ${predictionLogs.length} prediction logs successfully.`
    );
  } catch (error) {
    console.error('Database seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase, buildSeedDocuments };