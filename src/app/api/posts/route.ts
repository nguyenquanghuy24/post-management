import { NextRequest, NextResponse } from "next/server";
import { createPost, readPosts } from "@/lib/posts";
import type { PostInput } from "@/types/post";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const q = searchParams.get("q")?.trim().toLowerCase() ?? "";
  const status = searchParams.get("status") ?? "all";
  const category = searchParams.get("category") ?? "all";
  const page = Math.max(Number(searchParams.get("page")) || 1, 1);
  const pageSize = Math.min(Math.max(Number(searchParams.get("pageSize")) || 10, 1), 50);

  const posts = await readPosts();
  const filtered = posts.filter((post) => {
    const matchesQuery = !q || [post.title, post.slug, post.summary, post.author].some((value) => value.toLowerCase().includes(q));
    const matchesStatus = status === "all" || (status === "active" ? post.isActive : !post.isActive);
    const matchesCategory = category === "all" || post.category === category;
    return matchesQuery && matchesStatus && matchesCategory;
  });
  const start = (page - 1) * pageSize;
  return NextResponse.json({ items: filtered.slice(start, start + pageSize), total: filtered.length, page, pageSize });
}

export async function POST(request: NextRequest) {
  try {
    const input = (await request.json()) as PostInput;
    const post = await createPost(input);
    return NextResponse.json(post, { status: 201 });
  } catch {
    return NextResponse.json({ message: "Không thể tạo bài viết." }, { status: 400 });
  }
}
