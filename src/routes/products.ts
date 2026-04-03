import { Router, Request, Response, NextFunction } from "express";
import { PrismaClient } from "@prisma/client";
import {
  createProductSchema,
  updateProductSchema,
  listProductsSchema,
} from "../schemas";
import { computeFinalPrice } from "../services/pricing";

const router = Router();
const prisma = new PrismaClient();

// POST /products
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createProductSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const { sku, name, baseCost, currency, tags } = parsed.data;

    const existing = await prisma.product.findUnique({ where: { sku } });
    if (existing) {
      res.status(409).json({ error: "SKU already exists" });
      return;
    }

    const product = await prisma.product.create({
      data: { sku, name, baseCost, currency, tags },
    });

    let final_price: number;
    try {
      final_price = await computeFinalPrice(Number(product.baseCost));
    } catch {
      const err: any = new Error("pricing_unavailable");
      err.type = "pricing_unavailable";
      return next(err);
    }

    res.status(201).json({ ...product, baseCost: Number(product.baseCost), final_price });
  } catch (err) {
    next(err);
  }
});

// GET /products/:id
router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: String(req.params.id) },
    });

    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    let final_price: number;
    try {
      final_price = await computeFinalPrice(Number(product.baseCost));
    } catch {
      const err: any = new Error("pricing_unavailable");
      err.type = "pricing_unavailable";
      return next(err);
    }

    res.json({ ...product, baseCost: Number(product.baseCost), final_price });
  } catch (err) {
    next(err);
  }
});

// GET /products
router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = listProductsSchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const { limit, offset, q } = parsed.data;

    const where = q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { sku: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {};

    const [products, total] = await prisma.$transaction([
      prisma.product.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: { createdAt: "desc" },
      }),
      prisma.product.count({ where }),
    ]);

    res.json({
      data: products.map((p) => ({ ...p, baseCost: Number(p.baseCost) })),
      total,
      limit,
      offset,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /products/:id
router.patch("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = updateProductSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const product = await prisma.product.findUnique({
      where: { id: String(req.params.id) },
    });

    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    if (parsed.data.sku && parsed.data.sku !== product.sku) {
      const existing = await prisma.product.findUnique({
        where: { sku: parsed.data.sku },
      });
      if (existing) {
        res.status(409).json({ error: "SKU already exists" });
        return;
      }
    }

    const updated = await prisma.product.update({
      where: { id: String(req.params.id) },
      data: parsed.data,
    });

    let final_price: number;
    try {
      final_price = await computeFinalPrice(Number(updated.baseCost));
    } catch {
      const err: any = new Error("pricing_unavailable");
      err.type = "pricing_unavailable";
      return next(err);
    }

    res.json({ ...updated, baseCost: Number(updated.baseCost), final_price });
  } catch (err) {
    next(err);
  }
});

// DELETE /products/:id
router.delete("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: String(req.params.id) },
    });

    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    await prisma.product.delete({ where: { id: String(req.params.id) } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;