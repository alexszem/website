import type { NextFunction, Request, Response } from "express";
import sharp from "sharp";

const MAX_WIDTH: number = parseInt(process.env.MAX_WIDTH || "1250")
const MAX_HEIGHT: number = parseInt(process.env.MAX_HEIGHT || "750")

export async function validateImage(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (!req.file) {
    res.status(400).json({ error: "An image file is required." });
    return;
  }

  try {
    const metadata = await sharp(req.file.buffer).metadata();

    if (!metadata.format || !metadata.width || !metadata.height) {
      res.status(400).json({ error: "The uploaded file is not a valid image." });
      return;
    }

    if (metadata.width > MAX_WIDTH || metadata.height > MAX_HEIGHT) {
      res.status(400).json({
        error: `Image dimensions cannot exceed ${MAX_WIDTH}×${MAX_HEIGHT}px.`,
        width: metadata.width,
        height: metadata.height,
      });
      return;
    }

    next();
  } catch {
    res.status(400).json({ error: "The uploaded file is not a valid image." });
  }
}