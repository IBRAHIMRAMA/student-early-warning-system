const Joi = require('joi');

const GENDER_MAP = {
  male: 'M',
  m: 'M',
  female: 'F',
  f: 'F',
};

const DISABILITY_MAP = {
  yes: 'Y',
  y: 'Y',
  no: 'N',
  n: 'N',
};

const EDUCATION_MAP = {
  "bachelor's": 'HE Qualification',
  bachelors: 'HE Qualification',
  "master's": 'HE Qualification',
  masters: 'HE Qualification',
  'he qualification': 'HE Qualification',
  'high school': 'A Level or Equivalent',
  'a level or equivalent': 'A Level or Equivalent',
  'lower than a level': 'Lower Than A Level',
  'no formal quals': 'No Formal quals',
  'post graduate qualification': 'Post Graduate Qualification',
  postgraduate: 'Post Graduate Qualification',
};

const AGE_BAND_MAP = {
  '18-25': '0-35',
  '26-35': '0-35',
  '0-35': '0-35',
  '36-55': '35-55',
  '35-55': '35-55',
  '55<=': '55<=',
  '55+': '55<=',
};

function createMappedStringValidator(mapping, fieldLabel) {
  return (value, helpers) => {
    const key = String(value).trim().toLowerCase();
    const mapped = mapping[key];
    if (!mapped) {
      return helpers.message(
        `${fieldLabel} must be one of: ${[...new Set(Object.keys(mapping))].join(', ')}`
      );
    }
    return mapped;
  };
}

const studentInputSchema = Joi.object({
  student_id: Joi.string().trim().allow('', null).optional(),
  name: Joi.string().trim().allow('', null).optional(),
  gender: Joi.string()
    .trim()
    .required()
    .custom(createMappedStringValidator(GENDER_MAP, 'gender')),
  disability: Joi.string()
    .trim()
    .required()
    .custom(createMappedStringValidator(DISABILITY_MAP, 'disability')),
  highest_education: Joi.string()
    .trim()
    .required()
    .custom(createMappedStringValidator(EDUCATION_MAP, 'highest_education')),
  age_band: Joi.string()
    .trim()
    .required()
    .custom(createMappedStringValidator(AGE_BAND_MAP, 'age_band')),
  region: Joi.string().trim().empty('').default('East Anglian Region'),
  imd_band: Joi.string().trim().empty('').default('20-30%'),
  studied_credits: Joi.number().integer().greater(0).required(),
  num_of_prev_attempts: Joi.number().integer().min(0).required(),
  avg_score: Joi.number().min(0).max(100).required(),
  min_score: Joi.number().min(0).max(100).required(),
  max_score: Joi.number().min(0).max(100).required(),
  num_assessments: Joi.number().integer().min(0).required(),
  avg_submission_delay: Joi.number().required(),
});

/**
 * Validate and normalize student prediction payload into exact OULAD ML features.
 */
function validateStudent(req, res, next) {
  const { error, value } = studentInputSchema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    return res.status(400).json({
      error: 'Validation Error',
      details: error.details.map((detail) => detail.message),
    });
  }

  const { student_id, name, ...mlFeatures } = value;
  req.studentId = student_id && student_id.length > 0 ? student_id : null;
  req.studentName = name && name.length > 0 ? name : null;
  req.mlFeatures = mlFeatures;

  return next();
}

module.exports = {
  validateStudent,
  studentInputSchema,
  GENDER_MAP,
  DISABILITY_MAP,
  EDUCATION_MAP,
  AGE_BAND_MAP,
};
