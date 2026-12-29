
import { Router } from "express";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getDatabase } from "../config/database";
import { env } from "../config/env";
import {
  AuthRequest,
  requireApprovedSeller,
  requireAuth,
  requireRole,
} from "../middleware/auth";

const router = Router();

const listingSchema = z.object({
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().min(10).max(3000),
  images: z.array(z.string().url()).min(1).max(8),
  price: z.number().positive(),
  categoryId: z.string().refine(ObjectId.isValid),
  condition: z.enum(["new", "like-new", "good", "fair"]),
  location: z.string().trim().min(2).max(120),
});

const sslBaseUrl = env.SSLCOMMERZ_IS_LIVE
  ? "https://securepay.sslcommerz.com"
  : "https://sandbox.sslcommerz.com";

function paymentConfigured() {
  return Boolean(
    env.SSLCOMMERZ_STORE_ID && env.SSLCOMMERZ_STORE_PASSWORD
  );
}

function callbackUrl(path: string) {
  return `${env.SERVER_URL}/api/payments/sslcommerz/${path}`;
}

function redirectToClient(status: string, orderId?: string) {
  const url = new URL("/dashboard", env.CLIENT_URL);
  url.searchParams.set("payment", status);

  if (orderId) {
    url.searchParams.set("orderId", orderId);
  }

  return url.toString();
}

async function validateSslTransaction(valId: string) {
  if (!paymentConfigured()) {
    throw new Error("SSLCommerz credentials are not configured");
  }

  const params = new URLSearchParams({
    val_id: valId,
    store_id: env.SSLCOMMERZ_STORE_ID!,
    store_passwd: env.SSLCOMMERZ_STORE_PASSWORD!,
    format: "json",
  });

  const response = await fetch(
    `${sslBaseUrl}/validator/api/validationserverAPI.php?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error("Could not validate payment with SSLCommerz");
  }

  return response.json() as Promise<Record<string, unknown>>;
}

async function completeVerifiedPayment(
  body: Record<string, unknown>
): Promise<string | null> {
  const transactionId = String(body.tran_id ?? "");
  const valId = String(body.val_id ?? "");

  if (!transactionId || !valId) {
    return null;
  }

  const db = getDatabase();

  const payment = await db.collection("payments").findOne({
    transactionId,
  });

  if (!payment || !(payment.orderId instanceof ObjectId)) {
    return null;
  }

  const validation = await validateSslTransaction(valId);

  const validStatus =
    validation.status === "VALID" ||
    validation.status === "VALIDATED";

  const validTransaction =
    String(validation.tran_id ?? "") === transactionId;

  const validAmount =
    Number(validation.amount).toFixed(2) ===
    Number(payment.amount).toFixed(2);

  const validCurrency =
    String(validation.currency ?? "").toUpperCase() === "BDT";

  const safeRiskLevel = String(validation.risk_level ?? "0") === "0";

  if (
    !validStatus ||
    !validTransaction ||
    !validAmount ||
    !validCurrency ||
    !safeRiskLevel
  ) {
    await db.collection("payments").updateOne(
      { _id: payment._id, status: { $ne: "paid" } },
      {
        $set: {
          status: "verification_failed",
          validationResponse: validation,
          updatedAt: new Date(),
        },
      }
    );

    return null;
  }

  const now = new Date();

  const orderResult = await db.collection("orders").updateOne(
    {
      _id: payment.orderId,
      paymentStatus: "unpaid",
      status: "pending_payment",
    },
    {
      $set: {
        paymentStatus: "paid",
        status: "confirmed",
        updatedAt: now,
      },
    }
  );

  if (orderResult.matchedCount) {
    await db.collection("payments").updateOne(
      { _id: payment._id, status: { $ne: "paid" } },
      {
        $set: {
          status: "paid",
          validationId: valId,
          validationResponse: validation,
          paidAt: now,
          updatedAt: now,
        },
      }
    );
  } else if (payment.status !== "paid") {
    return null;
  }

  return String(payment.orderId);
}

async function markPaymentFailed(
  body: Record<string, unknown>,
  status: "failed" | "cancelled"
) {
  const transactionId = String(body.tran_id ?? "");

  if (!transactionId) return null;

  const db = getDatabase();

  const payment = await db.collection("payments").findOne({
    transactionId,
  });

  if (!payment || !(payment.orderId instanceof ObjectId)) {
    return null;
  }

  if (payment.status === "paid") {
    return String(payment.orderId);
  }

  const now = new Date();

  await db.collection("payments").updateOne(
    { _id: payment._id, status: { $ne: "paid" } },
    {
      $set: {
        status,
        updatedAt: now,
      },
    }
  );

  await db.collection("orders").updateOne(
    {
      _id: payment.orderId,
      paymentStatus: "unpaid",
      status: "pending_payment",
    },
    {
      $set: {
        status: status === "failed" ? "payment_failed" : "payment_cancelled",
        updatedAt: now,
      },
    }
  );

  return String(payment.orderId);
}

router.post("/payments/sslcommerz/success", async (req, res) => {
  console.log("[SSLCommerz] Success callback received", {
    hasTransactionId: Boolean(req.body?.tran_id),
    hasValidationId: Boolean(req.body?.val_id),
  });

  try {
    const orderId = await completeVerifiedPayment(req.body ?? {});

    if (!orderId) {
      console.error("[SSLCommerz] Payment verification returned no order");
      res.redirect(redirectToClient("verification_failed"));
      return;
    }

    console.log("[SSLCommerz] Payment verified successfully");
    res.redirect(redirectToClient("success", orderId));
  } catch (error) {
    console.error("[SSLCommerz] Success callback error:", error);
    res.redirect(redirectToClient("verification_failed"));
  }
});

router.post("/payments/sslcommerz/fail", async (req, res) => {
  console.log("[SSLCommerz] Failure callback received");

  try {
    const orderId = await markPaymentFailed(req.body ?? {}, "failed");
    res.redirect(redirectToClient("failed", orderId ?? undefined));
  } catch (error) {
    console.error("[SSLCommerz] Failure callback error:", error);
    res.redirect(redirectToClient("failed"));
  }
});

router.post("/payments/sslcommerz/cancel", async (req, res) => {
  console.log("[SSLCommerz] Cancellation callback received");

  try {
    const orderId = await markPaymentFailed(req.body ?? {}, "cancelled");
    res.redirect(redirectToClient("cancelled", orderId ?? undefined));
  } catch (error) {
    console.error("[SSLCommerz] Cancellation callback error:", error);
    res.redirect(redirectToClient("cancelled"));
  }
});

router.post("/payments/sslcommerz/ipn", async (req, res) => {
  console.log("[SSLCommerz] IPN received", {
    status: String(req.body?.status ?? ""),
    hasTransactionId: Boolean(req.body?.tran_id),
    hasValidationId: Boolean(req.body?.val_id),
  });

  try {
    const body = req.body ?? {};
    const status = String(body.status ?? "");

    if (status === "VALID" && body.val_id) {
      await completeVerifiedPayment(body);
    } else if (status === "FAILED") {
      await markPaymentFailed(body, "failed");
    } else if (status === "CANCELLED" || status === "EXPIRED") {
      await markPaymentFailed(body, "cancelled");
    }

    res.status(200).send("OK");
  } catch (error) {
    console.error("[SSLCommerz] IPN processing error:", error);
    res.status(500).send("Payment notification processing failed");
  }
});
router.use(requireAuth);
router.get("/wishlist", async (req: AuthRequest, res, next) => {
  try {
    const db = getDatabase();
    const wishlist = await db.collection<{ userId: ObjectId; listingIds: ObjectId[]; createdAt?: Date }>("wishlists").findOne({
      userId: req.user!._id,
    });

    const listingIds = wishlist?.listingIds ?? [];

    const listings = await db
      .collection("listings")
      .find({
        _id: { $in: listingIds },
        status: "approved",
      })
      .toArray();

    res.json({
      success: true,
      data: listings,
    });
  } catch (error) {
    next(error);
  }
});

router.post(
  "/wishlist/:listingId",
  async (req: AuthRequest, res, next) => {
    try {
      const listingId = typeof req.params.listingId === "string" ? req.params.listingId : "";

      if (!ObjectId.isValid(listingId)) {
        res.status(400).json({
          success: false,
          message: "Invalid listing ID",
        });
        return;
      }

      const db = getDatabase();
      const listingObjectId = new ObjectId(listingId);

      const listing = await db.collection("listings").findOne({
        _id: listingObjectId,
        status: "approved",
      });

      if (!listing) {
        res.status(404).json({
          success: false,
          message: "Listing not found",
        });
        return;
      }

      await db.collection<{ userId: ObjectId; listingIds: ObjectId[]; createdAt?: Date }>("wishlists").updateOne(
        { userId: req.user!._id },
        {
          $setOnInsert: {
            userId: req.user!._id,
            createdAt: new Date(),
          },
          $addToSet: {
            listingIds: listingObjectId,
          },
        },
        { upsert: true }
      );

      res.json({
        success: true,
        message: "Listing saved to wishlist",
      });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/wishlist/:listingId",
  async (req: AuthRequest, res, next) => {
    try {
      const listingId = typeof req.params.listingId === "string" ? req.params.listingId : "";

      if (!ObjectId.isValid(listingId)) {
        res.status(400).json({
          success: false,
          message: "Invalid listing ID",
        });
        return;
      }

      await getDatabase().collection<{ userId: ObjectId; listingIds: ObjectId[]; createdAt?: Date }>("wishlists").updateOne(
        { userId: req.user!._id },
        {
          $pull: {
            listingIds: new ObjectId(listingId),
          },
        }
      );

      res.json({
        success: true,
        message: "Listing removed from wishlist",
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/seller/apply",
  requireRole("user"),
  async (req: AuthRequest, res, next) => {
    try {
      const body = z
        .object({
          businessName: z.string().trim().min(2),
          businessDescription: z.string().trim().min(10),
        })
        .safeParse(req.body);

      if (!body.success) {
        res.status(400).json({
          success: false,
          message: "Invalid application",
        });
        return;
      }

      const db = getDatabase();

      const existing = await db.collection("sellerApplications").findOne({
        userId: req.user!._id,
        status: "pending",
      });

      if (existing) {
        res.status(409).json({
          success: false,
          message: "You already have a pending application",
        });
        return;
      }

      await db.collection("sellerApplications").insertOne({
        userId: req.user!._id,
        ...body.data,
        status: "pending",
        createdAt: new Date(),
      });

      await db.collection("user").updateOne(
        { _id: req.user!._id },
        {
          $set: {
            sellerStatus: "pending",
            updatedAt: new Date(),
          },
        }
      );

      res.status(201).json({
        success: true,
        message: "Seller application submitted",
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/seller/listings",
  requireApprovedSeller,
  async (req: AuthRequest, res, next) => {
    try {
      const parsed = listingSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid listing",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const now = new Date();

      const result = await getDatabase()
        .collection("listings")
        .insertOne({
          ...parsed.data,
          categoryId: new ObjectId(parsed.data.categoryId),
          sellerId: req.user!._id,
          status: "pending",
          isFeatured: false,
          views: 0,
          createdAt: now,
          updatedAt: now,
        });

      res.status(201).json({
        success: true,
        id: result.insertedId,
        message: "Listing submitted for review",
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/seller/listings",
  requireApprovedSeller,
  async (req: AuthRequest, res, next) => {
    try {
      const data = await getDatabase()
        .collection("listings")
        .find({ sellerId: req.user!._id })
        .sort({ createdAt: -1 })
        .toArray();

      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/seller/listings/:id",
  requireApprovedSeller,
  async (req: AuthRequest, res, next) => {
    try {
      const id = typeof req.params.id === "string" ? req.params.id : "";

      if (!ObjectId.isValid(id)) {
        res.status(404).json({
          success: false,
          message: "Listing not found",
        });
        return;
      }

      const parsed = listingSchema.partial().safeParse(req.body);

      if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) {
        res.status(400).json({
          success: false,
          message: "Invalid update",
        });
        return;
      }

      const update: Record<string, unknown> = {
        ...parsed.data,
        updatedAt: new Date(),
        status: "pending",
      };

      if (parsed.data.categoryId) {
        update.categoryId = new ObjectId(parsed.data.categoryId);
      }

      const result = await getDatabase()
        .collection("listings")
        .updateOne(
          {
            _id: new ObjectId(id),
            sellerId: req.user!._id,
          },
          { $set: update }
        );

      if (!result.matchedCount) {
        res.status(404).json({
          success: false,
          message: "Listing not found",
        });
        return;
      }

      res.json({
        success: true,
        message: "Listing updated and submitted for review",
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/orders",
  requireRole("user", "seller"),
  async (req: AuthRequest, res, next) => {
    try {
      const parsed = z
        .object({
          listingId: z.string().refine(ObjectId.isValid),
          shippingAddress: z.string().trim().min(8).max(500),
        })
        .safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid order",
        });
        return;
      }

      if (!paymentConfigured()) {
        res.status(503).json({
          success: false,
          message: "SSLCommerz payment credentials are not configured",
        });
        return;
      }

      const db = getDatabase();

      const listing = await db.collection("listings").findOne({
        _id: new ObjectId(parsed.data.listingId),
        status: "approved",
      });

      if (!listing) {
        res.status(404).json({
          success: false,
          message: "Listing is unavailable",
        });
        return;
      }

      if (String(listing.sellerId) === String(req.user!._id)) {
        res.status(400).json({
          success: false,
          message: "You cannot buy your own listing",
        });
        return;
      }

      const amount = Number(listing.price);

      if (!Number.isFinite(amount) || amount < 10 || amount > 500000) {
        res.status(400).json({
          success: false,
          message: "This listing price is outside the payment gateway limits",
        });
        return;
      }

      const now = new Date();

      const orderResult = await db.collection("orders").insertOne({
        buyerId: req.user!._id,
        sellerId: listing.sellerId,
        listingId: listing._id,
        amount,
        status: "pending_payment",
        paymentStatus: "unpaid",
        shippingAddress: parsed.data.shippingAddress,
        createdAt: now,
        updatedAt: now,
      });

      const orderId = orderResult.insertedId;
      const transactionId = `BC${orderId.toString()}`;

      const paymentResult = await db.collection("payments").insertOne({
        orderId,
        transactionId,
        amount,
        currency: "BDT",
        provider: "sslcommerz",
        status: "initiating",
        createdAt: now,
        updatedAt: now,
      });

      try {
        const form = new URLSearchParams({
          store_id: env.SSLCOMMERZ_STORE_ID!,
          store_passwd: env.SSLCOMMERZ_STORE_PASSWORD!,
          total_amount: amount.toFixed(2),
          currency: "BDT",
          tran_id: transactionId,
          success_url: callbackUrl("success"),
          fail_url: callbackUrl("fail"),
          cancel_url: callbackUrl("cancel"),
          ipn_url: callbackUrl("ipn"),
          shipping_method: "Courier",
          product_name: String(listing.title).slice(0, 100),
          product_category: "Pre-owned goods",
          product_profile: "physical-goods",
          cus_name: "Bechedaw Customer",
          cus_email: "customer@bechedaw.com",
          cus_add1: parsed.data.shippingAddress.slice(0, 100),
          cus_city: "Dhaka",
          cus_postcode: "1000",
          cus_country: "Bangladesh",
          cus_phone: "01700000000",
          ship_name: "Bechedaw Customer",
          ship_add1: parsed.data.shippingAddress.slice(0, 100),
          ship_city: "Dhaka",
          ship_postcode: "1000",
          ship_country: "Bangladesh",
          value_a: orderId.toString(),
        });

        const gatewayResponse = await fetch(
          `${sslBaseUrl}/gwprocess/v4/api.php`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: form.toString(),
          }
        );

        const gatewayData = (await gatewayResponse.json()) as {
          status?: string;
          GatewayPageURL?: string;
          sessionkey?: string;
          failedreason?: string;
        };

        if (
          !gatewayResponse.ok ||
          gatewayData.status !== "SUCCESS" ||
          !gatewayData.GatewayPageURL
        ) {
          throw new Error(
            gatewayData.failedreason || "Could not start SSLCommerz checkout"
          );
        }

        await db.collection("payments").updateOne(
          { _id: paymentResult.insertedId },
          {
            $set: {
              status: "pending",
              sessionKey: gatewayData.sessionkey ?? null,
              updatedAt: new Date(),
            },
          }
        );

        res.status(201).json({
          success: true,
          orderId,
          amount,
          paymentUrl: gatewayData.GatewayPageURL,
          message: "Payment session created",
        });
      } catch (error) {
        await db.collection("payments").updateOne(
          { _id: paymentResult.insertedId },
          {
            $set: {
              status: "initiation_failed",
              error:
                error instanceof Error
                  ? error.message
                  : "Payment initiation failed",
              updatedAt: new Date(),
            },
          }
        );

        await db.collection("orders").updateOne(
          { _id: orderId },
          {
            $set: {
              status: "payment_failed",
              updatedAt: new Date(),
            },
          }
        );

        throw error;
      }
    } catch (error) {
      next(error);
    }
  }
);

router.get("/orders/my", async (req: AuthRequest, res, next) => {
  try {
    const data = await getDatabase()
      .collection("orders")
      .find({
        $or: [
          { buyerId: req.user!._id },
          { sellerId: req.user!._id },
        ],
      })
      .sort({ createdAt: -1 })
      .toArray();

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

router.patch(
  "/orders/:id/shipped",
  requireApprovedSeller,
  async (req: AuthRequest, res, next) => {
    try {
      const id = typeof req.params.id === "string" ? req.params.id : "";

      if (!ObjectId.isValid(id)) {
        res.status(404).json({
          success: false,
          message: "Order not found",
        });
        return;
      }

      const result = await getDatabase()
        .collection("orders")
        .updateOne(
          {
            _id: new ObjectId(id),
            sellerId: req.user!._id,
            status: "confirmed",
            paymentStatus: "paid",
          },
          {
            $set: {
              status: "shipped",
              shippedAt: new Date(),
              updatedAt: new Date(),
            },
          }
        );

      if (!result.matchedCount) {
        res.status(409).json({
          success: false,
          message: "Order cannot be marked as shipped",
        });
        return;
      }

      res.json({
        success: true,
        message: "Order marked as shipped",
      });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/orders/:id/delivered",
  requireRole("user"),
  async (req: AuthRequest, res, next) => {
    try {
      const id = typeof req.params.id === "string" ? req.params.id : "";

      if (!ObjectId.isValid(id)) {
        res.status(404).json({
          success: false,
          message: "Order not found",
        });
        return;
      }

      const result = await getDatabase()
        .collection("orders")
        .updateOne(
          {
            _id: new ObjectId(id),
            buyerId: req.user!._id,
            status: "shipped",
            paymentStatus: "paid",
          },
          {
            $set: {
              status: "delivered",
              deliveredAt: new Date(),
              updatedAt: new Date(),
            },
          }
        );

      if (!result.matchedCount) {
        res.status(409).json({
          success: false,
          message: "Order cannot be marked delivered",
        });
        return;
      }

      res.json({
        success: true,
        message: "Order marked delivered",
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/reviews",
  requireRole("user"),
  async (req: AuthRequest, res, next) => {
    try {
      const parsed = z
        .object({
          orderId: z.string().refine(ObjectId.isValid),
          rating: z.number().int().min(1).max(5),
          comment: z.string().trim().min(3).max(1000),
        })
        .safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid review",
        });
        return;
      }

      const db = getDatabase();

      const order = await db.collection("orders").findOne({
        _id: new ObjectId(parsed.data.orderId),
        buyerId: req.user!._id,
        status: "delivered",
        paymentStatus: "paid",
      });

      if (!order) {
        res.status(403).json({
          success: false,
          message: "Only delivered orders can be reviewed",
        });
        return;
      }

      const exists = await db.collection("reviews").findOne({
        orderId: order._id,
      });

      if (exists) {
        res.status(409).json({
          success: false,
          message: "This order has already been reviewed",
        });
        return;
      }

      await db.collection("reviews").insertOne({
        orderId: order._id,
        reviewerId: req.user!._id,
        sellerId: order.sellerId,
        listingId: order.listingId,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        createdAt: new Date(),
      });

      res.status(201).json({
        success: true,
        message: "Review submitted",
      });
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === 11000
      ) {
        res.status(409).json({
          success: false,
          message: "This order has already been reviewed",
        });
        return;
      }

      next(error);
    }
  }
);

router.get(
  "/reviews/my",
  async (req: AuthRequest, res, next) => {
    try {
      const data = await getDatabase()
        .collection("reviews")
        .find({ reviewerId: req.user!._id })
        .sort({ createdAt: -1 })
        .toArray();

      res.json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get("/dashboard/summary", async (req: AuthRequest, res, next) => {
  try {
    const db = getDatabase();
    const userId = req.user!._id;

    const [orders, listings, reviews] = await Promise.all([
      db.collection("orders").countDocuments({
        $or: [{ buyerId: userId }, { sellerId: userId }],
      }),
      db.collection("listings").countDocuments({
        sellerId: userId,
      }),
      db.collection("reviews").countDocuments({
        reviewerId: userId,
      }),
    ]);

    res.json({
      success: true,
      data: {
        orders,
        listings,
        reviews,
        role: req.user!.role,
        sellerStatus: req.user!.sellerStatus,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
