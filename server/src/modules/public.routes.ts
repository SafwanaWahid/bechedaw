
import { Router, Request, Response, NextFunction } from "express";
import { ObjectId, Filter, Sort } from "mongodb";
import { getDatabase } from "../config/database";
import { Listing } from "../types/domain";
import { z } from "zod";

const router = Router();

const defaultCategories = [
  { name: "Electronics", slug: "electronics" },
  { name: "Home & Living", slug: "home-living" },
  { name: "Fashion", slug: "fashion" },
  { name: "Books", slug: "books" },
];

const querySchema = z
  .object({
    search: z.string().trim().optional(),
    category: z.string().optional(),
    condition: z.enum(["new", "like-new", "good", "fair"]).optional(),
    location: z.string().trim().optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    sort: z
      .enum(["newest", "price-asc", "price-desc", "popular"])
      .default("newest"),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(40).default(12),
  })
  .refine(
    (v) =>
      v.minPrice === undefined ||
      v.maxPrice === undefined ||
      v.minPrice <= v.maxPrice
  );

router.get("/categories", async (_req, res, next) => {
  try {
    const collection = getDatabase().collection("categories");

    await collection.bulkWrite(
      defaultCategories.map((category) => ({
        updateOne: {
          filter: { name: category.name },
          update: {
            $set: {
              isActive: true,
              updatedAt: new Date(),
            },
            $setOnInsert: {
              name: category.name,
              slug: category.slug,
              createdAt: new Date(),
            },
          },
          upsert: true,
        },
      }))
    );

    const data = await collection
      .find({ isActive: true })
      .sort({ name: 1 })
      .toArray();

    res.json({ success: true, data });
  } catch (e) {
    next(e);
  }
});

router.get("/listings", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = querySchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid filters",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const q = parsed.data;
    const filter: Filter<Listing> = { status: "approved" };

    if (q.search) {
      filter.$text = { $search: q.search };
    }

    if (q.category && ObjectId.isValid(q.category)) {
      filter.categoryId = new ObjectId(q.category);
    }

    if (q.condition) {
      filter.condition = q.condition;
    }

    if (q.location) {
      filter.location = {
        $regex: q.location.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      } as never;
    }

    if (q.minPrice !== undefined || q.maxPrice !== undefined) {
      filter.price = {
        ...(q.minPrice !== undefined ? { $gte: q.minPrice } : {}),
        ...(q.maxPrice !== undefined ? { $lte: q.maxPrice } : {}),
      } as never;
    }

    const sort: Sort =
      q.sort === "price-asc"
        ? { price: 1 }
        : q.sort === "price-desc"
          ? { price: -1 }
          : q.sort === "popular"
            ? { views: -1, createdAt: -1 }
            : { createdAt: -1 };

    const collection = getDatabase().collection<Listing>("listings");

    const [data, total] = await Promise.all([
      collection
        .find(filter)
        .sort(sort)
        .skip((q.page - 1) * q.limit)
        .limit(q.limit)
        .toArray(),
      collection.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data,
      pagination: {
        page: q.page,
        limit: q.limit,
        total,
        totalPages: Math.ceil(total / q.limit),
      },
    });
  } catch (e) {
    next(e);
  }
});

router.get("/listings/:id", async (req, res, next) => {
  try {
    const id = typeof req.params.id === "string" ? req.params.id : "";

    if (!ObjectId.isValid(id)) {
      res.status(404).json({
        success: false,
        message: "Listing not found",
      });
      return;
    }

    const data = await getDatabase()
      .collection<Listing>("listings")
      .findOneAndUpdate(
        {
          _id: new ObjectId(id),
          status: "approved",
        },
        { $inc: { views: 1 } },
        { returnDocument: "after" }
      );

    if (!data) {
      res.status(404).json({
        success: false,
        message: "Listing not found",
      });
      return;
    }

    res.json({ success: true, data });
  } catch (e) {
    next(e);
  }
});

export default router;
