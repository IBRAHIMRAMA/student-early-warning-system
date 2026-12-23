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
      url: '/',
      description: 'Current Host (Local / Production)',
    },
    {
      url: 'http://127.0.0.1:5000',
      description: 'Local Development Server',
    },
  ],
  tags: [
    { name: 'System', description: 'Service health and ML model metadata' },
    { name: 'Auth', description: 'Advisor registration, JWT login, and session verification' },
    { name: 'Dashboard', description: 'Aggregated academic advisor metrics' },
    { name: 'Students', description: 'Student profiles, filtering, and advisor interventions' },
    { name: 'Predictions', description: 'Real-time ML predictions and prediction logs' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      RegisterRequest: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 80, example: 'Dr. Ebrahim Ramadan' },
          email: { type: 'string', format: 'email', example: 'advisor@university.edu' },
          password: { type: 'string', minLength: 6, example: 'Advisor@2026' },
          department: { type: 'string', example: 'Computer Science' },
          role: {
            type: 'string',
            enum: ['advisor', 'admin'],
            default: 'advisor',
            description: 'Only authenticated admin callers may assign a role explicitly; public registrations default to advisor.',
          },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'advisor@university.edu' },
          password: { type: 'string', example: 'Advisor@2026' },
        },
      },
      InterventionRequest: {
        type: 'object',
        required: ['actionType', 'note'],
        properties: {
          actionType: {
            type: 'string',
            example: '1-on-1 Advising Session',
            description: 'e.g. Warning Email, 1-on-1 Advising Session, Academic Tutoring Referral, Follow-up Call',
          },
          note: { type: 'string', example: 'Scheduled advising check-in for Friday at 2 PM.' },
        },
      },
      InterventionStatusRequest: {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            enum: ['Pending', 'Completed'],
            description: 'Optional explicit status; if omitted, toggles between Pending and Completed.',
          },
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
          name: { type: 'string', nullable: true, example: 'Amina Hassan' },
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
    '/api/v1/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new advisor or admin account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RegisterRequest' },
            },
          },
        },
        responses: {
          201: { description: 'Account created and JWT returned' },
          400: { description: 'Validation error' },
          409: { description: 'Email already exists' },
        },
      },
    },
    '/api/v1/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate advisor and receive JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginRequest' },
            },
          },
        },
        responses: {
          200: { description: 'Login successful with advisor profile and JWT token' },
          400: { description: 'Validation error' },
          401: { description: 'Invalid email or password' },
        },
      },
    },
    '/api/v1/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get the currently authenticated advisor profile',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Authenticated advisor profile' },
          401: { description: 'Missing or invalid JWT' },
        },
      },
    },
    '/api/v1/dashboard/stats': {
      get: {
        tags: ['Dashboard'],
        summary: 'Get live aggregated metrics for the Academic Advisor dashboard',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Dashboard metrics retrieved successfully' },
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/api/v1/students': {
      get: {
        tags: ['Students'],
        summary: 'List students with filtering and pagination',
        security: [{ bearerAuth: [] }],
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
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/api/v1/students/{id}': {
      get: {
        tags: ['Students'],
        summary: 'Get a single student profile by student_id or MongoDB _id',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' }, example: 'STU-1001' },
        ],
        responses: {
          200: { description: 'Student profile retrieved' },
          401: { description: 'Unauthorized' },
          404: { description: 'Student not found' },
        },
      },
    },
    '/api/v1/students/{studentId}/interventions': {
      post: {
        tags: ['Students'],
        summary: 'Log a new advisor intervention on a student profile',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'studentId', in: 'path', required: true, schema: { type: 'string' }, example: 'STU-1002' },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/InterventionRequest' },
            },
          },
        },
        responses: {
          201: { description: 'Intervention created' },
          400: { description: 'Validation error' },
          401: { description: 'Unauthorized' },
          404: { description: 'Student not found' },
        },
      },
    },
    '/api/v1/students/{studentId}/interventions/{interventionId}': {
      patch: {
        tags: ['Students'],
        summary: 'Update or toggle an intervention status (Pending / Completed)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'studentId', in: 'path', required: true, schema: { type: 'string' }, example: 'STU-1002' },
          { name: 'interventionId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/InterventionStatusRequest' },
            },
          },
        },
        responses: {
          200: { description: 'Intervention status updated' },
          401: { description: 'Unauthorized' },
          404: { description: 'Student or intervention not found' },
        },
      },
    },
    '/api/v1/predict': {
      post: {
        tags: ['Predictions'],
        summary: 'Predict student academic risk via FastAPI ML service and log result',
        security: [{ bearerAuth: [] }],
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
          401: { description: 'Unauthorized' },
          503: { description: 'ML service unreachable' },
        },
      },
    },
    '/api/v1/predictions': {
      get: {
        tags: ['Predictions'],
        summary: 'List paginated prediction logs sorted by newest first',
        security: [{ bearerAuth: [] }],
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
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/api/v1/model-info': {
      get: {
        tags: ['System'],
        summary: 'Get Random Forest OULAD model evaluation metrics and feature schema',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Model metadata and performance metrics' },
          401: { description: 'Unauthorized' },
        },
      },
    },
  },
};

module.exports = swaggerSpec;
