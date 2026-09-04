import { prisma } from "../../lib/prisma";
import type { Item } from "../types";
import { deleteFile } from "./file";


export async function getAllItems(
  publicOnly: boolean,
  approvedOnly: boolean
) {
    const where = publicOnly
    ? {
        public: true,
        approved: true,
      }
    : approvedOnly
      ? {
          approved: true,
        }
      : undefined;

    const include = { creator: { select: { name: true } }}
                
    const items = await prisma.item.findMany({
      include,
      where
    });


  return items.map(({ creator, ...item }) => ({
    ...item,
    creatorName: creator?.name,
  }));
}

export async function createItem(
  input: Item,
  creatorId: number,
) {
  const file = await prisma.file.findUnique({
    where: {
      id: input.fileId,
    },
    select: {
      id: true,
    },
  });

  if (!file) {
    throw new Error(`File ${input.fileId} does not exist`);
  }

  const item = await prisma.item.create({
    data: {
      layer: input.layer,
      x: input.x,
      y: input.y,
      height: input.height,
      width: input.width,
      comment: input.comment,
      fileId: input.fileId,
      creatorId,
    },
    include: {
      creator: {
        select: {
          name: true,
        },
      },
    },
  });

  const { creator, ...result } = item;

  return {
    ...result,
    creatorName: creator?.name,
  };
}


export async function updateVisibility(
  itemId: number,
  isPublic: boolean,
) {
  return prisma.item.update({
    where: {
      id: itemId,
    },
    data: {
      public: isPublic,
    },
  });
}

export async function updateApproval(
  itemId: number,
  isApproved: boolean,
) {
  return prisma.item.update({
    where: {
      id: itemId,
    },
    data: {
      approved: isApproved,
    },
  });
}

export async function updateItem(
  itemId: number,
  input: Item,
  userId: number,
  isAdmin = false,
) {
  const existingItem = await prisma.item.findUnique({
    where: {
      id: itemId,
    },
    select: {
      id: true,
      creatorId: true,
      height: true,
      width: true,
    },
  });

  if (!existingItem) {
    throw new Error(`Item ${itemId} does not exist`);
  }

  if (!isAdmin && existingItem.creatorId !== userId) {
    throw new Error("You are not allowed to update this item");
  }

  const item = await prisma.item.update({
    where: {
      id: itemId,
    },
    data: {
      layer: input.layer,
      x: input.x,
      y: input.y,
      height: input.height,
      width: input.width,
      comment: input.comment,
    },
    include: {
      creator: {
        select: {
          name: true,
        },
      },
    },
  });

  const { creator, ...result } = item;

  return {
    ...result,
    creatorName: creator?.name,
  };
}

export async function deleteItem(itemId: number){
  const existingItem = await prisma.item.findFirst({where: { id: itemId }});
  if (!existingItem) return;
  await deleteFile(existingItem.fileId)
  await prisma.item.delete({where: {id: existingItem.id}})
}