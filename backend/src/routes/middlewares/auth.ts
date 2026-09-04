import type { NextFunction, Request, Response } from "express";
import type { Role } from "../../types";
import { authenticateUser } from "../../services/user";
import { validationResult } from "express-validator";

export interface AuthenticatedRequest extends Request {
  authRole?: Role;
}

function getCredentials(req: Request): {
  email?: string;
  token?: string;
} {
  const email =
    typeof req.headers["x-user-email"] === "string"
      ? req.headers["x-user-email"]
      : undefined;

  const token =
    typeof req.headers["x-user-token"] === "string"
      ? req.headers["x-user-token"]
      : undefined;

  return { email, token };
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, token } = getCredentials(req);

    if (!email || !token) {
      next();
      return;
    }

    const role = await authenticateUser(email, token);

    if (role) {
      req.authRole = role;
    }

    next();
  } catch (error) {
    next(error);
  }
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, token } = getCredentials(req);

    if (!email || !token) {
      res.status(401).json({
        error: "Authentication required",
      });
      return;
    }

    const role = await authenticateUser(email, token);

    if (!role) {
      res.status(401).json({
        error: "Invalid credentials",
      });
      return;
    }

    req.authRole = role;
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, token } = getCredentials(req);

    if (!email || !token) {
      res.status(401).json({
        error: "Authentication required",
      });
      return;
    }

    const role = await authenticateUser(email, token);

    if (!role) {
      res.status(401).json({
        error: "Invalid credentials",
      });
      return;
    }

    if (role !== "admin") {
      res.status(403).json({
        error: "Administrator access required",
      });
      return;
    }

    req.authRole = role;
    next();
  } catch (error) {
    next(error);
  }
}