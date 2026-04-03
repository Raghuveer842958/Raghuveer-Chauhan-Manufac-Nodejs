"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listProductsSchema = exports.updateProductSchema = exports.createProductSchema = void 0;
const zod_1 = require("zod");
exports.createProductSchema = zod_1.z.object({
    sku: zod_1.z
        .string()
        .min(3)
        .max(32)
        .regex(/^[a-zA-Z0-9_-]+$/, "SKU must be letters, numbers, _ or -"),
    name: zod_1.z.string().min(1).max(120),
    baseCost: zod_1.z
        .number()
        .min(0)
        .refine((v) => /^\d+(\.\d{1,2})?$/.test(v.toString()), {
        message: "baseCost must have at most 2 decimal places",
    }),
    currency: zod_1.z
        .string()
        .length(3)
        .regex(/^[A-Z]{3}$/, "currency must be 3 uppercase letters"),
    tags: zod_1.z
        .array(zod_1.z.string().min(1).max(20))
        .max(10)
        .default([]),
});
exports.updateProductSchema = exports.createProductSchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
});
exports.listProductsSchema = zod_1.z.object({
    limit: zod_1.z.coerce.number().min(1).max(100).default(20),
    offset: zod_1.z.coerce.number().min(0).default(0),
    q: zod_1.z.string().min(1).max(64).optional(),
});
