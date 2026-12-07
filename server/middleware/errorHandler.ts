import { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  console.error('API Error:', err);

  const statusCode = err.statusCode || (err instanceof SyntaxError ? 400 : 500);
  let message = err.message || 'Something went wrong. Please try again.';

  if (err instanceof SyntaxError && err.message.includes('JSON')) {
    message = 'Invalid request payload format. Please ensure valid JSON.';
  }

  res.status(statusCode).json({
    success: false,
    message,
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
}
