const express = require('express');
const { register, login, getMe } = require('../controllers/authController');
const { getHealth } = require('../controllers/healthController');
const { getDashboardStats } = require('../controllers/dashboardController');
const {
  listStudents,
  getStudentById,
  addIntervention,
  toggleInterventionStatus,
} = require('../controllers/studentController');
const { createPrediction, listPredictions } = require('../controllers/predictionController');
const { getModelInfo } = require('../controllers/modelInfoController');
const { validateStudent } = require('../middlewares/validateStudent');
const { protect, optionalProtect } = require('../middlewares/authMiddleware');

const router = express.Router();

// Public routes
router.get('/health', getHealth);
router.post('/auth/register', optionalProtect, register);
router.post('/auth/login', login);

// Protected auth route
router.get('/auth/me', protect, getMe);

// Protected application routes
router.get('/dashboard/stats', protect, getDashboardStats);
router.get('/students', protect, listStudents);
router.get('/students/:id', protect, getStudentById);
router.post('/students/:studentId/interventions', protect, addIntervention);
router.patch('/students/:studentId/interventions/:interventionId', protect, toggleInterventionStatus);
router.post('/predict', protect, validateStudent, createPrediction);
router.get('/predictions', protect, listPredictions);
router.get('/model-info', protect, getModelInfo);

module.exports = router;
