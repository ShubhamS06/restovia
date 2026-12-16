import type { Response } from 'express';

export function sendOk<T>(response: Response, data: T, message = 'OK', status = 200) {
  return response.status(status).json({ success: true, message, data });
}
