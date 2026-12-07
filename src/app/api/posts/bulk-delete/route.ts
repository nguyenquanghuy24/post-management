import { NextRequest, NextResponse } from "next/server";
import { errorResponse, validationError } from "@/lib/api";
import { deletePosts } from "@/lib/posts";
import { bulkDeleteInputSchema } from "@/lib/validators/post";

export async function POST(request: NextRequest) {
  try {
    const parsedBody = bulkDeleteInputSchema.safeParse(await request.json());
    if (!parsedBody.success) return validationError(parsedBody.error);
    const deleted = await deletePosts(parsedBody.data.ids);
    return NextResponse.json({ ok: true, deleted });
  } catch (error) {
    return errorResponse(error, "Không thể xóa các bài viết.");
  }
}
