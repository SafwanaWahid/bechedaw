import { NextFunction, Request, Response } from "express";
export function notFound(_req: Request, res: Response) {
  res.status(404).json({ success: false, message: "API route not found" });
}
export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  const message = error instanceof Error ? error.message : "Internal server error";
  res.status(500).json({ success: false, message: process.env.NODE_ENV === "production" ? "Internal server error" : message });
}
