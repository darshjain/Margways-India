import winston from 'winston';
import path from 'path';

// Custom log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.prettyPrint()
);

// Create logger instance
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  defaultMeta: { service: 'margways-backend' },
  transports: [
    // Console transport
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    
    // File transports
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    
    // Separate transport for API requests
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'api.log'),
      level: 'http',
      maxsize: 5242880, // 5MB
      maxFiles: 10,
    })
  ],
  
  // Handle uncaught exceptions
  exceptionHandlers: [
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'exceptions.log')
    })
  ],
  
  // Handle unhandled promise rejections
  rejectionHandlers: [
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'rejections.log')
    })
  ]
});

// Create logs directory if it doesn't exist
import fs from 'fs';
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Custom log levels for different operations
export const logLevels = {
  API_REQUEST: 'http',
  API_RESPONSE: 'http',
  DATABASE_QUERY: 'debug',
  EXTERNAL_API_CALL: 'info',
  AUTHENTICATION: 'info',
  AUTHORIZATION: 'warn',
  VALIDATION_ERROR: 'warn',
  BUSINESS_LOGIC: 'info',
  PERFORMANCE: 'debug',
  SECURITY: 'warn'
};

// Helper functions for structured logging
export const logApiRequest = (req: any, res: any, next: any) => {
  const start = Date.now();
  
  logger.http('API Request', {
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString(),
    userId: req.user?.userId || 'anonymous'
  });

  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.http('API Response', {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      timestamp: new Date().toISOString()
    });
  });

  next();
};

export const logDatabaseQuery = (operation: string, collection: string, query?: any, duration?: number) => {
  logger.debug('Database Query', {
    operation,
    collection,
    query: query ? JSON.stringify(query) : undefined,
    duration: duration ? `${duration}ms` : undefined,
    timestamp: new Date().toISOString()
  });
};

export const logExternalApiCall = (service: string, endpoint: string, status: number, duration?: number) => {
  logger.info('External API Call', {
    service,
    endpoint,
    status,
    duration: duration ? `${duration}ms` : undefined,
    timestamp: new Date().toISOString()
  });
};

export const logAuthentication = (action: string, userId?: string, success: boolean = true) => {
  logger.info('Authentication Event', {
    action,
    userId,
    success,
    timestamp: new Date().toISOString()
  });
};

export const logSecurityEvent = (event: string, details: any) => {
  logger.warn('Security Event', {
    event,
    details,
    timestamp: new Date().toISOString()
  });
};

export const logPerformance = (operation: string, duration: number, metadata?: any) => {
  logger.debug('Performance Metric', {
    operation,
    duration: `${duration}ms`,
    metadata,
    timestamp: new Date().toISOString()
  });
};

export const logBusinessLogic = (action: string, entity: string, entityId?: string, metadata?: any) => {
  logger.info('Business Logic Event', {
    action,
    entity,
    entityId,
    metadata,
    timestamp: new Date().toISOString()
  });
};
