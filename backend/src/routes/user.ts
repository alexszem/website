import { Router, type Request, type Response } from "express";
import { body, matchedData, query } from "express-validator";

import { activateUser, createUser } from "../services/user";
import { requireAdmin, respondWithValidationErrors } from "./middlewares/validation";

const router = Router();

const createUserValidators = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .bail()
    .isEmail()
    .withMessage("A valid email is required")
    .normalizeEmail(),

  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .bail()
    .isLength({ min: 2, max: 100 })
    .withMessage("Name must be between 2 and 100 characters"),
];

const activateUserValidators = [
  query("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .bail()
    .isEmail()
    .withMessage("A valid email is required")
    .normalizeEmail(),
];

router.post(
  "/user",
  createUserValidators,
  async (req: Request, res: Response) => {
    if (respondWithValidationErrors(req, res)) return;

    const { email, name } = matchedData<{
      email: string;
      name: string;
    }>(req);

    try {
      const user = await createUser(email, name);

      res.status(201).json({
        message: "User created successfully",
        user,
      });
    } catch (error) {
        res.status(409).json({
            error: "A user with this email already exists",
        });
    }
  },
);

router.get(
  "/user/activate",
  requireAdmin,
  activateUserValidators,
  async (req: Request, res: Response) => {
    if (respondWithValidationErrors(req, res)) return;

    const { email } = matchedData<{
      email: string;
    }>(req);

    try {
      const user = await activateUser(email);

      res.status(200).json({
        message: "User activated successfully",
        user,
      });
    } catch (error) {
      console.error("Failed to activate user:", error);

      res.status(500).json({
        error: "Failed to activate user",
      });
    }
  },
);

export default router;