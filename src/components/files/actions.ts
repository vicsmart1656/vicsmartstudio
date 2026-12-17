"use server";

import { db } from "@/lib/db";
import { completeUpload, createUpload, FileError } from "@/lib/files";
import { getSession } from "@/lib/session";

export type StartUpload = {
  /** "message": chat attachment. "delivery": studio deliverable for an order. */
  purpose: "message" | "delivery";
  /** Admin + message: the client's id. Delivery: the order id. Client: unused. */
  target?: string;
  name: string;
  size: number;
  type: string;
};

type Started = { fileId: string; url: string; headers: Record<string, string> };

export async function startUpload(input: StartUpload): Promise<Started | { error: string }> {
  const session = await getSession();
  if (!session) return { error: "Please sign in again." };
  const { user } = session;
  const admin = user.role === "ADMIN";
  try {
    if (input.purpose === "message") {
      let ownerClientId = user.id;
      if (admin) {
        const client = await db.user.findFirst({
          where: { id: input.target ?? "", role: "CLIENT" },
          select: { id: true },
        });
        if (!client) return { error: "Client not found." };
        ownerClientId = client.id;
      } else if (user.accountStatus !== "ACTIVE") {
        return { error: "Your account isn't active." };
      }
      return await createUpload({
        uploaderId: user.id,
        ownerClientId,
        kind: "ATTACHMENT",
        name: String(input.name),
        size: Number(input.size),
        contentType: String(input.type),
      });
    }
    if (input.purpose === "delivery" && admin) {
      const order = await db.order.findUnique({
        where: { id: input.target ?? "" },
        select: { id: true, clientId: true },
      });
      if (!order) return { error: "Order not found." };
      return await createUpload({
        uploaderId: user.id,
        ownerClientId: order.clientId,
        kind: "DELIVERABLE",
        orderId: order.id,
        name: String(input.name),
        size: Number(input.size),
        contentType: String(input.type),
      });
    }
    return { error: "Not allowed." };
  } catch (err) {
    if (err instanceof FileError) return { error: err.message };
    console.error("[upload start]", err);
    return { error: "Couldn't start the upload." };
  }
}

export async function finishUpload(fileId: string) {
  const session = await getSession();
  if (!session) return { error: "Please sign in again." };
  try {
    return { file: await completeUpload(String(fileId), session.user.id) };
  } catch (err) {
    if (err instanceof FileError) return { error: err.message };
    console.error("[upload finish]", err);
    return { error: "Couldn't finish the upload." };
  }
}
