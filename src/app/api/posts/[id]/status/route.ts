import { NextRequest, NextResponse } from "next/server";
import { getPost, updatePost } from "@/lib/posts";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  const id = Number((await params).id);
  const current = await getPost(id);
  if (!current) return NextResponse.json({ message: "Không tìm thấy bài viết." }, { status: 404 });
  const body = (await request.json()) as { isActive?: boolean };
  const post = await updatePost(id, { ...current, isActive: Boolean(body.isActive) });
  return NextResponse.json(post);
}
