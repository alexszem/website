import { Router, type NextFunction, type Request, type Response } from "express";
import { param, matchedData, validationResult } from "express-validator";

import { createFile, deleteFile, readStoredFile } from "../services/file";
import multer from "multer";
import { validateImage } from "./middlewares/image";
import { optionalAuth, requireAdmin, type AuthenticatedRequest } from "./middlewares/auth";

const router = Router();

const fileIdValidator = [
  param("id")
    .trim()
    .notEmpty()
    .withMessage("File ID is required")
    .bail()
    .isInt()
    .withMessage("File ID must be an Integer"),
];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
});


function respondWithValidationErrors(
  req: Request,
  res: Response,
): boolean {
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

router.post(
  "/file",
  upload.single("file"),
  validateImage,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const uploadedFile = req.file!;

      const file = new File(
        [uploadedFile.buffer],
        uploadedFile.originalname,
        {
          type: uploadedFile.mimetype,
        },
      );

      const savedFile = await createFile(file);

      res.status(201).json(savedFile);
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  "/file/:id",
  optionalAuth,
  fileIdValidator,
  async (req: AuthenticatedRequest, res: Response) => {
    if (respondWithValidationErrors(req, res)) return;

    const { id } = matchedData<{ id: number }>(req);

    try {
      const publicOnly = !!req.authRole
      const approvedOnly = req.authRole != "admin" 
      const file = await readStoredFile(id, publicOnly, approvedOnly);

      res
        .status(200)
        .type("application/octet-stream")
        .send(file);
    } catch (error) {
      console.error(`Failed to read file ${id}:`, error);

      res.status(500).json({
        error: "Failed to read file",
      });
    }
  },
);

router.delete(
  "/file/:id",
  requireAdmin,
  fileIdValidator,
  async (req: AuthenticatedRequest, res: Response) => {
    if (respondWithValidationErrors(req, res)) return;

    const { id } = matchedData<{ id: number }>(req);

    try {
      await deleteFile(id);

      res.status(204).send();
    } catch (error) {
      console.error(`Failed to delete file ${id}:`, error);

      res.status(500).json({
        error: "Failed to delete file",
      });
    }
  },
);

export default router;