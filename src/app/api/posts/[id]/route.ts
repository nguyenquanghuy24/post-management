import { NextRequest, NextResponse } from "next/server";
import { errorResponse, validationError } from "@/lib/api";
import { deletePosts, getPost, updatePost } from "@/lib/posts";
import { parsePostId, postInputSchema } from "@/lib/validators/post";

type Params = { params: Promise<{ id: string }> };

function invalidIdResponse() {
  return NextResponse.json(
    { error: { code: "INVALID_ID", message: "Id bài viết không hợp lệ." } },
    { status: 400 },
  );
}

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const id = parsePostId((await params).id);
    if (id === null) return invalidIdResponse();
    const post = await getPost(id);
    return post
      ? NextResponse.json(post)
      : NextResponse.json(
          { error: { code: "NOT_FOUND", message: "Không tìm thấy bài viết." } },
          { status: 404 },
        );
  } catch (error) {
    return errorResponse(error, "Không thể tải bài viết.");
  }
}

export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const id = parsePostId((await params).id);
    if (id === null) return invalidIdResponse();
    const parsedBody = postInputSchema.safeParse(await request.json());
    if (!parsedBody.success) return validationError(parsedBody.error);
    const post = await updatePost(id, parsedBody.data);
    return post
      ? NextResponse.json(post)
      : NextResponse.json(
          { error: { code: "NOT_FOUND", message: "Không tìm thấy bài viết." } },
          { status: 404 },
        );
  } catch (error) {
    return errorResponse(error, "Không thể cập nhật bài viết.");
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const id = parsePostId((await params).id);
    if (id === null) return invalidIdResponse();
    const deleted = await deletePosts([id]);
    return deleted
      ? NextResponse.json({ ok: true })
      : NextResponse.json(
          { error: { code: "NOT_FOUND", message: "Không tìm thấy bài viết." } },
          { status: 404 },
        );
  } catch (error) {
    return errorResponse(error, "Không thể xóa bài viết.");
  }
}
