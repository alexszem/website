import "dotenv/config";

import { randomUUID } from "node:crypto";
import {
  mkdir,
  readFile,
  unlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";

import { prisma } from "../../lib/prisma";

const imageDirectory = process.env.IMAGE_PATH;

if (!imageDirectory) {
  throw new Error("IMAGE_PATH is not defined");
}

function getStoragePath(filename: string): string {
  const resolvedDirectory = path.resolve(imageDirectory!);
  const resolvedFile = path.resolve(resolvedDirectory, filename);
  return resolvedFile;
}

export async function createFile(file: File) {
  const originalExtension = path.extname(file.name).toLowerCase();

  const storedFilename = `${randomUUID()}${originalExtension}`;
  const storagePath = getStoragePath(storedFilename);

  await mkdir(imageDirectory!, { recursive: true });

  const bytes = Buffer.from(await file.arrayBuffer());

  await writeFile(storagePath, bytes, {
    flag: "wx", // Fail rather than overwrite an existing file.
  });

  try {
    return await prisma.file.create({
      data: {
        filename: storedFilename,
        filetype: file.type || "application/octet-stream",
      },
    });
  } catch (error) {
    // Avoid leaving an orphaned file if the database operation fails.
    await unlink(storagePath).catch(() => undefined);
    throw error;
  }
}

export async function readStoredFile(id: number, publicOnly: boolean, approvedOnly: boolean) {
  const accessFilter = publicOnly
    ? {
        public: true,
        approved: true,
      }
    : approvedOnly
      ? {
          approved: true,
        }
      : {};

  const file = await prisma.file.findUniqueOrThrow({
    where: {
      id,
      ...accessFilter,
    },
  });

  const storagePath = getStoragePath(file.filename);
  const data = await readFile(storagePath);

  return data;
}

export async function deleteFile(id: number) {
  const file = await prisma.file.findUniqueOrThrow({
    where: { id },
    include: {
      item: true
    }
  });

  await prisma.file.delete({
    where: { id },
  });

  const storagePath = getStoragePath(file.filename);

  await unlink(storagePath);
}