const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vihaan Glass & Interiors API',
    version: '1.0.0',
    description: 'API for health checks and project enquiry submissions.',
  },
  servers: [{ url: '/', description: 'Current API host' }],
  tags: [
    { name: 'General', description: 'API status and service information' },
    { name: 'Contact enquiries', description: 'Submit a project enquiry' },
  ],
  paths: {
    '/': {
      get: {
        tags: ['General'],
        summary: 'Get API information',
        responses: {
          '200': {
            description: 'API name and available endpoints',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string', example: 'Vihaan Glass & Interiors API' },
                    status: { type: 'string', example: 'ok' },
                    endpoints: {
                      type: 'object',
                      properties: {
                        health: { type: 'string', example: '/api/health' },
                        contactForm: { type: 'string', example: '/api/forms' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/health': {
      get: {
        tags: ['General'],
        summary: 'Check API health',
        responses: {
          '200': {
            description: 'API is available',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status'],
                  properties: { status: { type: 'string', enum: ['ok'] } },
                },
              },
            },
          },
        },
      },
    },
    '/api/forms': {
      get: {
        tags: ['Contact enquiries'],
        summary: 'Get contact form usage guidance',
        responses: {
          '200': {
            description: 'Instructions for submitting an enquiry',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string', example: 'Submit a contact enquiry with POST.' },
                    method: { type: 'string', enum: ['POST'] },
                    requiredFields: { type: 'array', items: { type: 'string' } },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['Contact enquiries'],
        summary: 'Submit a project enquiry',
        description: 'Valid submissions are stored in MongoDB and sent to the owner through WhatsApp Cloud API when configured. All fields are required.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ContactEnquiry' },
              example: {
                name: 'Avery Taylor',
                email: 'avery@example.com',
                phone: '+1 555 010 1234',
                service: 'Architectural glass',
                message: 'I would like a glass partition for a home renovation.',
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Enquiry saved and WhatsApp accepted the owner notification',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Message' }, example: { message: 'Your enquiry was saved and WhatsApp accepted the owner notification for delivery.', notificationSent: true } } },
          },
          '202': {
            description: 'Enquiry saved, but WhatsApp notification was not sent',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Message' }, example: { message: 'Your enquiry was saved, but the WhatsApp owner notification is not configured.', notificationSent: false } } },
          },
          '400': {
            description: 'Invalid or missing enquiry fields',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Message' }, example: { message: 'Enter a valid email address.' } } },
          },
          '500': {
            description: 'The enquiry could not be saved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Message' }, example: { message: 'We could not save your enquiry. Please try again later.' } } },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      ContactEnquiry: {
        type: 'object',
        required: ['name', 'email', 'phone', 'service', 'message'],
        properties: {
          name: { type: 'string', minLength: 1, maxLength: 100, example: 'Avery Taylor' },
          email: { type: 'string', format: 'email', maxLength: 254, example: 'avery@example.com' },
          phone: { type: 'string', minLength: 7, maxLength: 30, pattern: '^[+\\d() .-]{7,30}$', example: '+1 555 010 1234' },
          service: {
            type: 'string',
            enum: ['Architectural glass', 'Windows & doors', 'Interior detailing', 'Something else'],
          },
          message: { type: 'string', minLength: 1, maxLength: 2000, example: 'Tell us a little about your project.' },
        },
      },
      Message: {
        type: 'object',
        required: ['message'],
        properties: {
          message: { type: 'string' },
          notificationSent: { type: 'boolean', description: 'Whether WhatsApp accepted the owner notification for delivery.' },
        },
      },
    },
  },
} as const

export default openApiSpec