import type { Response } from "express";
import { validationResult } from "express-validator";


export function respondWithValidationErrors(req: Request, res: Response): boolean {
  const errors = validationResult(req);

  if (errors.isEmpty()) {
    return false;
  }

  res.status(400).json({
    error: "Validation failed",
    fields: errors.array(),
  });

  return true;
}