const mongoose = require('mongoose');
const Student = require('../models/Student');
const { AGE_BAND_MAP, EDUCATION_MAP } = require('../middlewares/validateStudent');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /api/v1/students
 * Filter and paginate students by search, risk_status, age_band, and education.
 */
async function listStudents(req, res, next) {
  try {
    const {
      search,
      risk_status: riskStatus,
      age_band: ageBand,
      education,
      page = 1,
      limit = 10,
    } = req.query;

    const query = {};

    if (search && String(search).trim().length > 0) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      query.$or = [{ student_id: regex }, { name: regex }];
    }

    if (riskStatus !== undefined && String(riskStatus).trim() !== '') {
      const normalizedStatus = String(riskStatus).trim().toLowerCase();
      if (['at-risk', 'at_risk', 'true', '1'].includes(normalizedStatus)) {
        query.is_at_risk = true;
      } else if (['safe', 'false', '0'].includes(normalizedStatus)) {
        query.is_at_risk = false;
      } else if (normalizedStatus === 'low') {
        query.risk_level = 'Low';
      } else if (normalizedStatus === 'moderate') {
        query.risk_level = 'Moderate';
      } else if (normalizedStatus === 'high') {
        query.risk_level = 'High';
      }
    }

    if (ageBand && String(ageBand).trim() !== '') {
      const key = String(ageBand).trim().toLowerCase();
      query.age_band = AGE_BAND_MAP[key] || String(ageBand).trim();
    }

    if (education && String(education).trim() !== '') {
      const key = String(education).trim().toLowerCase();
      query.highest_education = EDUCATION_MAP[key] || String(education).trim();
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [students, total] = await Promise.all([
      Student.find(query)
        .sort({ risk_probability: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Student.countDocuments(query),
    ]);

    res.status(200).json({
      data: students,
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

function buildStudentLookup(id) {
  const conditions = [{ student_id: id }];
  if (mongoose.Types.ObjectId.isValid(id)) {
    conditions.push({ _id: id });
  }
  return { $or: conditions };
}

/**
 * GET /api/v1/students/:id
 * Retrieve a single student profile by student_id or MongoDB _id.
 */
async function getStudentById(req, res, next) {
  try {
    const { id } = req.params;
    const student = await Student.findOne(buildStudentLookup(id)).lean();

    if (!student) {
      return res.status(404).json({
        error: 'Not Found',
        message: `Student with id "${id}" was not found`,
      });
    }

    return res.status(200).json(student);
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/v1/students/:studentId/interventions
 * Add a new advisor intervention note to a student profile.
 */
async function addIntervention(req, res, next) {
  try {
    const { studentId } = req.params;
    const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';
    const actionType = typeof req.body?.actionType === 'string' ? req.body.actionType.trim() : '';

    if (!note || !actionType) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Both actionType and note are required.',
      });
    }

    const student = await Student.findOne(buildStudentLookup(studentId));
    if (!student) {
      return res.status(404).json({
        error: 'Not Found',
        message: `Student with id "${studentId}" was not found`,
      });
    }

    const advisorName = req.user?.name || 'Academic Advisor';
    student.interventions.push({
      note,
      actionType,
      status: 'Pending',
      advisorName,
      createdAt: new Date(),
    });

    await student.save();
    const created = student.interventions[student.interventions.length - 1];

    return res.status(201).json({
      intervention: created,
      interventions: student.interventions,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/v1/students/:studentId/interventions/:interventionId
 * Toggle an intervention status between Pending and Completed.
 */
async function toggleInterventionStatus(req, res, next) {
  try {
    const { studentId, interventionId } = req.params;
    const student = await Student.findOne(buildStudentLookup(studentId));

    if (!student) {
      return res.status(404).json({
        error: 'Not Found',
        message: `Student with id "${studentId}" was not found`,
      });
    }

    const intervention = student.interventions.id(interventionId);
    if (!intervention) {
      return res.status(404).json({
        error: 'Not Found',
        message: `Intervention with id "${interventionId}" was not found`,
      });
    }

    const requestedStatus = req.body?.status;
    if (requestedStatus === 'Pending' || requestedStatus === 'Completed') {
      intervention.status = requestedStatus;
    } else {
      intervention.status = intervention.status === 'Completed' ? 'Pending' : 'Completed';
    }

    await student.save();

    return res.status(200).json({
      intervention,
      interventions: student.interventions,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listStudents,
  getStudentById,
  addIntervention,
  toggleInterventionStatus,
};
