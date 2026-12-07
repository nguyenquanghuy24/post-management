import { NextRequest, NextResponse } from "next/server";
import { errorResponse, validationError } from "@/lib/api";
import { getPost, updatePost } from "@/lib/posts";
import { parsePostId, statusInputSchema } from "@/lib/validators/post";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const id = parsePostId((await params).id);
    if (id === null) {
      return NextResponse.json(
        { error: { code: "INVALID_ID", message: "Id bài viết không hợp lệ." } },
        { status: 400 },
      );
    }
    const current = await getPost(id);
    if (!current) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Không tìm thấy bài viết." } },
        { status: 404 },
      );
    }
    const parsedBody = statusInputSchema.safeParse(await request.json());
    if (!parsedBody.success) return validationError(parsedBody.error);
    const post = await updatePost(id, {
      ...current,
      isActive: parsedBody.data.isActive,
    });
    return NextResponse.json(post);
  } catch (error) {
    return errorResponse(error, "Không thể cập nhật trạng thái bài viết.");
  }
}
