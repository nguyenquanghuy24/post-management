import { z } from "zod";
import { POST_CATEGORIES } from "@/types/post";

const httpUrl = z
  .string()
  .trim()
  .url("Phải là URL hợp lệ.")
  .refine(
    (value) => /^https?:\/\//i.test(value),
    "Chỉ chấp nhận URL http hoặc https.",
  );

export const postInputSchema = z.object({
  thumbnail: httpUrl,
  title: z.string().trim().min(3).max(200),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(200)
    .regex(/^[a-z0-9-]+$/),
  summary: z.string().trim().min(10).max(2000),
  content: z.string().trim().min(10).max(50_000),
  category: z.enum(POST_CATEGORIES),
  order: z.number().int().min(0).max(1_000_000),
  publishedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày phải có dạng YYYY-MM-DD."),
  author: z.string().trim().min(2).max(120),
  isActive: z.boolean(),
});

export const statusInputSchema = z.object({ isActive: z.boolean() });

export const bulkDeleteInputSchema = z.object({
  ids: z
    .array(z.number().int().positive())
    .min(1)
    .max(100)
    .superRefine((ids, context) => {
      if (new Set(ids).size !== ids.length) {
        context.addIssue({
          code: "custom",
          message: "Danh sách id không được trùng.",
        });
      }
    }),
});

export const postsQuerySchema = z.object({
  q: z.string().trim().max(200).default(""),
  status: z.enum(["all", "active", "inactive"]).default("all"),
  category: z.union([z.literal("all"), z.enum(POST_CATEGORIES)]).default("all"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export function parsePostId(value: string) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
