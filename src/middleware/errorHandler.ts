import { Request, Response, NextFunction } from "express";

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  console.error(err);

  if (err.type === "pricing_unavailable") {
    res.status(502).json({ error: "pricing_unavailable" });
    return;
  }

  res.status(500).json({ error: "internal_server_error" });
}