import { NextRequest, NextResponse } from "next/server";
import { deletePosts } from "@/lib/posts";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { ids?: number[] };
  if (!Array.isArray(body.ids) || !body.ids.length) return NextResponse.json({ message: "Danh sách bài viết không hợp lệ." }, { status: 400 });
  const deleted = await deletePosts(body.ids.map(Number));
  return NextResponse.json({ ok: true, deleted });
}
