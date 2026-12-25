
import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";
import { env } from "../config/env";
import { getDatabase } from "../config/database";

const router = Router();

router.post("/chat", async (req, res, next) => {
  try {
    const parsed = z.object({
      message: z.string().trim().min(1).max(1000),
      history: z.array(
        z.object({
          role: z.enum(["user", "model"]),
          text: z.string().max(2000)
        })
      ).max(12).optional()
    }).safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Please enter a valid message"
      });
      return;
    }

    if (!env.GEMINI_API_KEY) {
      res.status(503).json({
        success: false,
        message: "AI assistant is not configured yet"
      });
      return;
    }

    const products = await getDatabase()
      .collection("listings")
      .find({ status: "approved" })
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(30)
      .project({
        title: 1,
        description: 1,
        price: 1,
        location: 1,
        condition: 1
      })
      .toArray();

    const catalog = products
      .map(p => `${p.title} | ৳${p.price} | ${p.condition} | ${p.location} | ${p.description}`)
      .join("\n");

    const model = new GoogleGenerativeAI(env.GEMINI_API_KEY)
      .getGenerativeModel({ model: env.GEMINI_MODEL });

    const history = (parsed.data.history ?? [])
      .filter(h => h.text.trim().length > 0)
      .filter((h, i, arr) => i > 0 || h.role === "user")
      .map(h => ({
        role: h.role,
        parts: [{ text: h.text }]
      }));

    const validHistory = history[0]?.role === "user"
      ? history
      : [];

    const chat = model.startChat({
      history: validHistory
    });

    const result = await chat.sendMessage(
      `You are Bechedaw's helpful marketplace assistant. Only recommend products in this live catalogue. Never invent products, prices, stock, or seller information. If there is no match, say so. Be concise and safe.

LIVE APPROVED CATALOGUE:
${catalog}

USER MESSAGE: ${parsed.data.message}`
    );

    res.json({
      success: true,
      reply: result.response.text()
    });
  } catch (e) {
    next(e);
  }
});

export default router;
