const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'StudentRisk Academic Advisor API',
    version: '1.0.0',
    description:
      'REST API for the StudentRisk Early Warning System, bridging MongoDB Atlas student records with the Python FastAPI ML inference service.',
  },
  servers: [
    {
      url: 'http://127.0.0.1:5000',
      description: 'Local Development Server',
    },
  ],
  tags: [
    { name: 'System', description: 'Service health and ML model metadata' },
    { name: 'Auth', description: 'Demo advisor authentication' },
    { name: 'Dashboard', description: 'Aggregated academic advisor metrics' },
    { name: 'Students', description: 'Student profiles and filtering' },
    { name: 'Predictions', description: 'Real-time ML predictions and prediction logs' },
  ],
  components: {
    schemas: {
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'advisor@university.edu' },
          password: { type: 'string', example: 'advisor123' },
        },
      },
      PredictRequest: {
        type: 'object',
        required: [
          'gender',
          'disability',
          'highest_education',
          'age_band',
          'studied_credits',
          'num_of_prev_attempts',
          'avg_score',
          'min_score',
          'max_score',
          'num_assessments',
          'avg_submission_delay',
        ],
        properties: {
          student_id: { type: 'string', nullable: true, example: 'STU-1001' },
          gender: { type: 'string', example: 'Male', description: 'Male/M or Female/F' },
          disability: { type: 'string', example: 'No', description: 'Yes/Y or No/N' },
          highest_education: {
            type: 'string',
            example: "Bachelor's",
            description: "Supports UI strings (Bachelor's, Master's, High School) or OULAD values",
          },
          age_band: {
            type: 'string',
            example: '18-25',
            description: 'Supports UI strings (18-25, 26-35, 36-55) or OULAD values (0-35, 35-55, 55<=)',
          },
          region: { type: 'string', default: 'East Anglian Region', example: 'East Anglian Region' },
          imd_band: { type: 'string', default: '20-30%', example: '20-30%' },
          studied_credits: { type: 'integer', minimum: 1, example: 60 },
          num_of_prev_attempts: { type: 'integer', minimum: 0, example: 0 },
          avg_score: { type: 'number', minimum: 0, maximum: 100, example: 75.5 },
          min_score: { type: 'number', minimum: 0, maximum: 100, example: 60.0 },
          max_score: { type: 'number', minimum: 0, maximum: 100, example: 90.0 },
          num_assessments: { type: 'integer', minimum: 0, example: 5 },
          avg_submission_delay: { type: 'number', example: 0.0 },
        },
      },
    },
  },
  paths: {
    '/api/v1/health': {
      get: {
        tags: ['System'],
        summary: 'Check Node server, MongoDB, and Python ML service health',
        responses: {
          200: { description: 'All services healthy' },
          503: { description: 'One or more dependent services unavailable' },
        },
      },
    },
    '/api/v1/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Demo advisor login',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginRequest' },
            },
          },
        },
        responses: {
          200: { description: 'Login successful with demo advisor profile and token' },
          400: { description: 'Validation error' },
        },
      },
    },
    '/api/v1/dashboard/stats': {
      get: {
        tags: ['Dashboard'],
        summary: 'Get live aggregated metrics for the Academic Advisor dashboard',
        responses: {
          200: { description: 'Dashboard metrics retrieved successfully' },
        },
      },
    },
    '/api/v1/students': {
      get: {
        tags: ['Students'],
        summary: 'List students with filtering and pagination',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Search by student_id or name' },
          {
            name: 'risk_status',
            in: 'query',
            schema: { type: 'string' },
            description: 'Filter by at-risk, safe, Low, Moderate, or High',
          },
          { name: 'age_band', in: 'query', schema: { type: 'string' } },
          { name: 'education', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: {
          200: { description: 'Paginated list of students' },
        },
      },
    },
    '/api/v1/students/{id}': {
      get: {
        tags: ['Students'],
        summary: 'Get a single student profile by student_id or MongoDB _id',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' }, example: 'STU-1001' },
        ],
        responses: {
          200: { description: 'Student profile retrieved' },
          404: { description: 'Student not found' },
        },
      },
    },
    '/api/v1/predict': {
      post: {
        tags: ['Predictions'],
        summary: 'Predict student academic risk via FastAPI ML service and log result',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/PredictRequest' },
            },
          },
        },
        responses: {
          200: { description: 'Prediction completed and logged' },
          400: { description: 'Input validation error' },
          503: { description: 'ML service unreachable' },
        },
      },
    },
    '/api/v1/predictions': {
      get: {
        tags: ['Predictions'],
        summary: 'List paginated prediction logs sorted by newest first',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          {
            name: 'risk_level',
            in: 'query',
            schema: { type: 'string', enum: ['Low', 'Moderate', 'High'] },
          },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: {
          200: { description: 'Paginated prediction logs' },
        },
      },
    },
    '/api/v1/model-info': {
      get: {
        tags: ['System'],
        summary: 'Get Random Forest OULAD model evaluation metrics and feature schema',
        responses: {
          200: { description: 'Model metadata and performance metrics' },
        },
      },
    },
  },
};

module.exports = swaggerSpec;
