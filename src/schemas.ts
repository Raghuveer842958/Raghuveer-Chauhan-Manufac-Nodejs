import { z } from "zod";

export const createProductSchema = z.object({
  sku: z
    .string()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_-]+$/, "SKU must be letters, numbers, _ or -"),
  name: z.string().min(1).max(120),
  baseCost: z
    .number()
    .min(0)
    .refine((v) => /^\d+(\.\d{1,2})?$/.test(v.toString()), {
      message: "baseCost must have at most 2 decimal places",
    }),
  currency: z
    .string()
    .length(3)
    .regex(/^[A-Z]{3}$/, "currency must be 3 uppercase letters"),
  tags: z
    .array(z.string().min(1).max(20))
    .max(10)
    .default([]),
});

export const updateProductSchema = createProductSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const listProductsSchema = z.object({
  limit: z.coerce.number().min(1).max(100).default(20),
  offset: z.coerce.number().min(0).default(0),
  q: z.string().min(1).max(64).optional(),
});