
import { NextFunction, Request, Response } from "express";
import { ObjectId } from "mongodb";
import { jwtVerify, createRemoteJWKSet } from "jose";
import { getDatabase } from "../config/database";
import { env } from "../config/env";
import { User } from "../types/domain";

export interface AuthRequest extends Request {
  user?: User;
}

const jwks = createRemoteJWKSet(
  new URL(`${env.BETTER_AUTH_URL}/api/auth/jwks`)
);

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const header = req.header("authorization");

    if (!header?.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const token = header.slice(7);

    const { payload } = await jwtVerify(token, jwks, {
      issuer: env.BETTER_AUTH_URL,
      audience: env.BETTER_AUTH_URL,
    });

    const userId = typeof payload.sub === "string" ? payload.sub : "";

    if (!ObjectId.isValid(userId)) {
      res.status(401).json({
        success: false,
        message: "Invalid access token",
      });
      return;
    }

    const user = await getDatabase()
      .collection<User>("user")
      .findOne({
        _id: new ObjectId(userId),
        isBanned: { $ne: true },
      });

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Account unavailable",
      });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired access token",
    });
  }
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission",
      });
      return;
    }

    next();
  };
}

export function requireApprovedSeller(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  if (
    !req.user ||
    req.user.role !== "seller" ||
    req.user.sellerStatus !== "approved"
  ) {
    res.status(403).json({
      success: false,
      message: "An approved seller account is required",
    });
    return;
  }

  next();
}
