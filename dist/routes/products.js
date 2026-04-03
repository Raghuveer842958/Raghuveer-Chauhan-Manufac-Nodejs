"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
// import { PrismaClient } from "@prisma/client";
const schemas_1 = require("../schemas");
const pricing_1 = require("../services/pricing");
const router = (0, express_1.Router)();
const prisma = new client_1.PrismaClient();
// POST /products
router.post("/", async (req, res, next) => {
    try {
        const parsed = schemas_1.createProductSchema.safeParse(req.body);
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
        let final_price;
        try {
            final_price = await (0, pricing_1.computeFinalPrice)(Number(product.baseCost));
        }
        catch {
            const err = new Error("pricing_unavailable");
            err.type = "pricing_unavailable";
            return next(err);
        }
        res.status(201).json({ ...product, baseCost: Number(product.baseCost), final_price });
    }
    catch (err) {
        next(err);
    }
});
// GET /products/:id
router.get("/:id", async (req, res, next) => {
    try {
        const product = await prisma.product.findUnique({
            where: { id: String(req.params.id) },
        });
        if (!product) {
            res.status(404).json({ error: "Product not found" });
            return;
        }
        let final_price;
        try {
            final_price = await (0, pricing_1.computeFinalPrice)(Number(product.baseCost));
        }
        catch {
            const err = new Error("pricing_unavailable");
            err.type = "pricing_unavailable";
            return next(err);
        }
        res.json({ ...product, baseCost: Number(product.baseCost), final_price });
    }
    catch (err) {
        next(err);
    }
});
// GET /products
router.get("/", async (req, res, next) => {
    try {
        const parsed = schemas_1.listProductsSchema.safeParse(req.query);
        if (!parsed.success) {
            res.status(400).json({ error: parsed.error.flatten() });
            return;
        }
        const { limit, offset, q } = parsed.data;
        const where = q
            ? {
                OR: [
                    { name: { contains: q, mode: "insensitive" } },
                    { sku: { contains: q, mode: "insensitive" } },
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
    }
    catch (err) {
        next(err);
    }
});
// PATCH /products/:id
router.patch("/:id", async (req, res, next) => {
    try {
        const parsed = schemas_1.updateProductSchema.safeParse(req.body);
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
        let final_price;
        try {
            final_price = await (0, pricing_1.computeFinalPrice)(Number(updated.baseCost));
        }
        catch {
            const err = new Error("pricing_unavailable");
            err.type = "pricing_unavailable";
            return next(err);
        }
        res.json({ ...updated, baseCost: Number(updated.baseCost), final_price });
    }
    catch (err) {
        next(err);
    }
});
// DELETE /products/:id
router.delete("/:id", async (req, res, next) => {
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
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
