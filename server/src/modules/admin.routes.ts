
import { Router } from "express";
import { ObjectId } from "mongodb";
import { getDatabase } from "../config/database";
import { AuthRequest, requireAuth, requireRole } from "../middleware/auth";

const router = Router();
function getPendingPagination(query: typeof import("express").request.query) {
  const page = typeof query.page === "string" ? Number(query.page) : 1;
  const limit = typeof query.limit === "string" ? Number(query.limit) : 8;
  const search = typeof query.search === "string" ? query.search.trim().slice(0, 100) : "";

  return { page, limit, search };
}

function escapeSearch(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

router.use(requireAuth, requireRole("admin"));

router.get("/overview", async (req, res, next) => {
  try {
    const db = getDatabase();
    const from = typeof req.query.from === "string" ? new Date(req.query.from) : null;
    const to = typeof req.query.to === "string" ? new Date(req.query.to) : null;

    if (
      (from && Number.isNaN(from.getTime())) ||
      (to && Number.isNaN(to.getTime())) ||
      (from && to && from > to)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid overview date range",
      });
      return;
    }

    if (to && /^\d{4}-\d{2}-\d{2}$/.test(req.query.to as string)) {
      to.setUTCHours(23, 59, 59, 999);
    }

    const dateFilter: Record<string, Date> = {};
    if (from) dateFilter.$gte = from;
    if (to) dateFilter.$lte = to;

    const listingFilter: Record<string, unknown> = {};
    const orderFilter: Record<string, unknown> = {};

    if (from || to) {
      listingFilter.createdAt = dateFilter;
      orderFilter.createdAt = dateFilter;
    }

    const [users, sellers, listings, pendingListings, orders, revenue, categories] =
      await Promise.all([
        db.collection("user").countDocuments(),
        db.collection("user").countDocuments({
          role: "seller",
          sellerStatus: "approved",
        }),
        db.collection("listings").countDocuments(listingFilter),
        db.collection("listings").countDocuments({
          ...listingFilter,
          status: "pending",
        }),
        db.collection("orders").countDocuments(orderFilter),
        db.collection("orders")
          .aggregate([
            {
              $match: {
                ...orderFilter,
                paymentStatus: "paid",
              },
            },
            { $group: { _id: null, total: { $sum: "$amount" } } },
          ])
          .toArray(),
        db.collection("categories").countDocuments({ isActive: true }),
      ]);

    res.json({
      success: true,
      data: {
        users,
        sellers,
        listings,
        pendingListings,
        orders,
        revenue: revenue[0]?.total ?? 0,
        categories,
      },
    });
  } catch (e) {
    next(e);
  }
});

router.get("/listings/pending", async (req, res, next) => {
  try {
    const { page, limit, search } = getPendingPagination(req.query);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 40
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
      return;
    }

    const matchStages: Record<string, unknown>[] = [
      { $match: { status: "pending" } },
      {
        $lookup: {
          from: "user",
          localField: "sellerId",
          foreignField: "_id",
          as: "seller",
        },
      },
      {
        $unwind: {
          path: "$seller",
          preserveNullAndEmptyArrays: true,
        },
      },
    ];

    if (search) {
      const regex = new RegExp(escapeSearch(search), "i");
      matchStages.push({
        $match: {
          $or: [
            { title: regex },
            { location: regex },
            { "seller.name": regex },
            { "seller.email": regex },
          ],
        },
      });
    }

    const collection = getDatabase().collection("listings");

    const [items, countResult] = await Promise.all([
      collection
        .aggregate([
          ...matchStages,
          { $sort: { createdAt: -1 } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
        ])
        .toArray(),
      collection
        .aggregate([...matchStages, { $count: "total" }])
        .toArray(),
    ]);

    const total = countResult[0]?.total ?? 0;

    res.json({
      success: true,
      data: {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (e) {
    next(e);
  }
});

router.get("/sellers/pending", async (req, res, next) => {
  try {
    const { page, limit, search } = getPendingPagination(req.query);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 40
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
      return;
    }

    const matchStages: Record<string, unknown>[] = [
      { $match: { status: "pending" } },
      {
        $lookup: {
          from: "user",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      {
        $unwind: {
          path: "$user",
          preserveNullAndEmptyArrays: true,
        },
      },
    ];

    if (search) {
      const regex = new RegExp(escapeSearch(search), "i");
      matchStages.push({
        $match: {
          $or: [
            { businessName: regex },
            { businessDescription: regex },
            { "user.name": regex },
            { "user.email": regex },
          ],
        },
      });
    }

    const collection = getDatabase().collection("sellerApplications");

    const [items, countResult] = await Promise.all([
      collection
        .aggregate([
          ...matchStages,
          { $sort: { createdAt: -1 } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
        ])
        .toArray(),
      collection
        .aggregate([...matchStages, { $count: "total" }])
        .toArray(),
    ]);

    const total = countResult[0]?.total ?? 0;

    res.json({
      success: true,
      data: {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (e) {
    next(e);
  }
});
router.patch("/listings/:id/status", async (req: AuthRequest, res, next) => {
  try {
    const id = typeof req.params.id === "string" ? req.params.id : "";

    if (!ObjectId.isValid(id) || !["approved", "rejected"].includes(req.body.status)) {
      res.status(400).json({
        success: false,
        message: "Invalid listing status update",
      });
      return;
    }

    const result = await getDatabase()
      .collection("listings")
      .updateOne(
        { _id: new ObjectId(id), status: "pending" },
        {
          $set: {
            status: req.body.status,
            updatedAt: new Date(),
          },
        }
      );

    if (!result.matchedCount) {
      res.status(404).json({
        success: false,
        message: "Pending listing not found",
      });
      return;
    }

    await getDatabase().collection("adminAuditLogs").insertOne({
      adminId: req.user!._id,
      action: `listing_${req.body.status}`,
      targetType: "listing",
      targetId: new ObjectId(id),
      createdAt: new Date(),
    });

    res.json({
      success: true,
      message: `Listing ${req.body.status}`,
    });
  } catch (e) {
    next(e);
  }
});

router.patch("/sellers/:id/status", async (req: AuthRequest, res, next) => {
  try {
    const id = typeof req.params.id === "string" ? req.params.id : "";
    const status = req.body.status;

    if (!ObjectId.isValid(id) || !["approved", "rejected"].includes(status)) {
      res.status(400).json({
        success: false,
        message: "Invalid seller status update",
      });
      return;
    }

    const db = getDatabase();
    const objectId = new ObjectId(id);

    const application = await db.collection("sellerApplications").findOne({
      status: "pending",
      $or: [{ _id: objectId }, { userId: objectId }],
    });

    if (!application) {
      res.status(404).json({
        success: false,
        message: "Pending seller application not found",
      });
      return;
    }

    const claimed = await db.collection("sellerApplications").updateOne(
      { _id: application._id, status: "pending" },
      {
        $set: {
          status,
          reviewedBy: req.user!._id,
          reviewedAt: new Date(),
        },
      }
    );

    if (!claimed.modifiedCount) {
      res.status(409).json({
        success: false,
        message: "This seller application has already been reviewed",
      });
      return;
    }

    const userResult = await db.collection("user").updateOne(
      { _id: application.userId },
      {
        $set: {
          role: status === "approved" ? "seller" : "user",
          sellerStatus: status,
          updatedAt: new Date(),
        },
      }
    );

    if (!userResult.matchedCount) {
      await db.collection("sellerApplications").updateOne(
        { _id: application._id, status },
        {
          $set: { status: "pending" },
          $unset: { reviewedBy: "", reviewedAt: "" },
        }
      );

      res.status(404).json({
        success: false,
        message: "Applicant account not found",
      });
      return;
    }

    await db.collection("adminAuditLogs").insertOne({
      adminId: req.user!._id,
      action: `seller_${status}`,
      targetType: "seller",
      targetId: application._id,
      createdAt: new Date(),
    });

    res.json({
      success: true,
      message: `Seller ${status}`,
    });
  } catch (e) {
    next(e);
  }
});
router.get("/analytics", async (req, res, next) => {
  try {
    const db = getDatabase();
    const from = typeof req.query.from === "string" ? new Date(req.query.from) : null;
    const to = typeof req.query.to === "string" ? new Date(req.query.to) : null;

    if (
      (from && Number.isNaN(from.getTime())) ||
      (to && Number.isNaN(to.getTime())) ||
      (from && to && from > to)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid analytics date range",
      });
      return;
    }

    if (to && /^\d{4}-\d{2}-\d{2}$/.test(req.query.to as string)) {
      to.setUTCHours(23, 59, 59, 999);
    }

    const dateFilter: Record<string, Date> = {};
    if (from) dateFilter.$gte = from;
    if (to) dateFilter.$lte = to;

    const revenueMatch: Record<string, unknown> = {
      paymentStatus: "paid",
    };
    if (from || to) revenueMatch.createdAt = dateFilter;

    const listingMatch: Record<string, unknown> = {};
    if (from || to) listingMatch.createdAt = dateFilter;

    const [monthlyRevenue, listingStatuses, popularCategories] =
      await Promise.all([
        db.collection("orders")
          .aggregate([
            { $match: revenueMatch },
            {
              $group: {
                _id: {
                  year: { $year: "$createdAt" },
                  month: { $month: "$createdAt" },
                },
                revenue: { $sum: "$amount" },
                orders: { $sum: 1 },
              },
            },
            { $sort: { "_id.year": 1, "_id.month": 1 } },
          ])
          .toArray(),
        db.collection("listings")
          .aggregate([
            { $match: listingMatch },
            { $group: { _id: "$status", count: { $sum: 1 } } },
            {
              $project: {
                _id: 0,
                status: "$_id",
                count: 1,
              },
            },
          ])
          .toArray(),
        db.collection("listings")
          .aggregate([
            { $match: { ...listingMatch, status: "approved" } },
            {
              $lookup: {
                from: "categories",
                localField: "categoryId",
                foreignField: "_id",
                as: "category",
              },
            },
            { $unwind: "$category" },
            {
              $group: {
                _id: "$category.name",
                count: { $sum: 1 },
              },
            },
            { $sort: { count: -1 } },
            { $limit: 8 },
          ])
          .toArray(),
      ]);

    res.json({
      success: true,
      data: {
        monthlyRevenue,
        listingStatuses,
        popularCategories,
      },
    });
  } catch (e) {
    next(e);
  }
});


router.get("/audit-logs", async (req: AuthRequest, res, next) => {
  try {
    const db = getDatabase();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(40, Math.max(1, Number(req.query.limit) || 10));
    const search = String(req.query.search || "").trim().slice(0, 100);

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
      return;
    }

    const filter: Record<string, unknown> = {};

    if (search) {
      const regex = new RegExp(escapeSearch(search), "i");
      filter.$or = [
        { action: regex },
        { targetType: regex },
      ];
    }

    const [items, total] = await Promise.all([
      db.collection("adminAuditLogs")
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
      db.collection("adminAuditLogs").countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
});
export default router;


