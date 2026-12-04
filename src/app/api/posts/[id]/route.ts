import { NextRequest, NextResponse } from "next/server";
import { deletePosts, getPost, updatePost } from "@/lib/posts";
import type { PostInput } from "@/types/post";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const post = await getPost(Number((await params).id));
  return post ? NextResponse.json(post) : NextResponse.json({ message: "Không tìm thấy bài viết." }, { status: 404 });
}

export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const id = Number((await params).id);
    const post = await updatePost(id, (await request.json()) as PostInput);
    return post ? NextResponse.json(post) : NextResponse.json({ message: "Không tìm thấy bài viết." }, { status: 404 });
  } catch {
    return NextResponse.json({ message: "Không thể cập nhật bài viết." }, { status: 400 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const deleted = await deletePosts([Number((await params).id)]);
  return deleted ? NextResponse.json({ ok: true }) : NextResponse.json({ message: "Không tìm thấy bài viết." }, { status: 404 });
}
