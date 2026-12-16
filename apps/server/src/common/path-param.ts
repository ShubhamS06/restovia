import { AppError } from './errors.js';

export function pathParam(value: string | string[] | undefined, name: string) {
  if (typeof value !== 'string' || !value) throw new AppError(400, 'INVALID_PATH_PARAMETER', `Invalid ${name}.`);
  return value;
}
