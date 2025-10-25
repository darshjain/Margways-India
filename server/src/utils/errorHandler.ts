import { Request, Response, NextFunction } from 'express';
import { logger, logSecurityEvent } from './logger';

// Custom error classes
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public timestamp: string;
  public path?: string;
  public method?: string;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.timestamp = new Date().toISOString();
    
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  public field: string;
  public value: any;

  constructor(message: string, field: string, value: any) {
    super(message, 400);
    this.field = field;
    this.value = value;
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication failed') {
    super(message, 401);
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Access denied') {
    super(message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409);
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Too many requests') {
    super(message, 429);
  }
}

export class ExternalServiceError extends AppError {
  public service: string;
  public originalError?: any;

  constructor(service: string, message: string, originalError?: any) {
    super(`External service error (${service}): ${message}`, 502);
    this.service = service;
    this.originalError = originalError;
  }
}

// Error handling middleware
export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let err = error as AppError;

  // Handle different types of errors
  if (error.name === 'ValidationError') {
    err = new ValidationError('Validation failed', 'unknown', null);
  } else if (error.name === 'CastError') {
    err = new ValidationError('Invalid ID format', 'id', null);
  } else if (error.name === 'MongoError' && (error as any).code === 11000) {
    err = new ConflictError('Duplicate entry found');
  } else if (error.name === 'JsonWebTokenError') {
    err = new AuthenticationError('Invalid token');
  } else if (error.name === 'TokenExpiredError') {
    err = new AuthenticationError('Token expired');
  } else if (!(error instanceof AppError)) {
    err = new AppError('Internal server error', 500, false);
  }

  // Log the error
  logger.error('Error occurred', {
    error: {
      name: err.name,
      message: err.message,
      statusCode: err.statusCode,
      stack: err.stack,
      isOperational: err.isOperational,
      timestamp: err.timestamp,
      path: req.path,
      method: req.method,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      userId: (req as any).user?.userId || 'anonymous'
    }
  });

  // Log security events for authentication/authorization errors
  if (err.statusCode === 401 || err.statusCode === 403) {
    logSecurityEvent('Access Denied', {
      path: req.path,
      method: req.method,
      ip: req.ip,
      userId: (req as any).user?.userId || 'anonymous',
      error: err.message
    });
  }

  // Send error response
  const errorResponse: any = {
    success: false,
    error: {
      message: err.message,
      statusCode: err.statusCode,
      timestamp: err.timestamp
    }
  };

  // Include additional details in development
  if (process.env.NODE_ENV === 'development') {
    errorResponse.error.stack = err.stack;
    errorResponse.error.path = req.path;
    errorResponse.error.method = req.method;
  }

  // Include field information for validation errors
  if (err instanceof ValidationError) {
    errorResponse.error.field = err.field;
    errorResponse.error.value = err.value;
  }

  res.status(err.statusCode).json(errorResponse);
};

// Async error wrapper
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Validation middleware
export const validateRequest = (schema: any) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const { error } = schema.validate(req.body);
      if (error) {
        throw new ValidationError(error.details[0].message, error.details[0].path[0], req.body[error.details[0].path[0]]);
      }
      next();
    } catch (err) {
      next(err);
    }
  };
};

// Rate limiting error handler
export const rateLimitHandler = (req: Request, res: Response) => {
  logSecurityEvent('Rate Limit Exceeded', {
    ip: req.ip,
    path: req.path,
    method: req.method,
    userAgent: req.get('User-Agent')
  });
  
  throw new RateLimitError('Too many requests from this IP, please try again later');
};

// 404 handler
export const notFoundHandler = (req: Request, res: Response, next: NextFunction) => {
  const error = new NotFoundError(`Route ${req.originalUrl} not found`);
  next(error);
};

// Global unhandled rejection handler
process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
  logger.error('Unhandled Promise Rejection', {
    reason: reason?.message || reason,
    stack: reason?.stack,
    promise: promise.toString()
  });
  
  // Close server gracefully
  process.exit(1);
});

// Global uncaught exception handler
process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception', {
    name: error.name,
    message: error.message,
    stack: error.stack
  });
  
  // Close server gracefully
  process.exit(1);
});

// Graceful shutdown handler
export const gracefulShutdown = (server: any) => {
  return (signal: string) => {
    logger.info(`Received ${signal}. Starting graceful shutdown...`);
    
    server.close(() => {
      logger.info('Server closed successfully');
      process.exit(0);
    });
    
    // Force close after 10 seconds
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };
};
