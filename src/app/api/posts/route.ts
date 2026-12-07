import { NextRequest, NextResponse } from "next/server";
import { errorResponse, validationError } from "@/lib/api";
import { createPost, readPosts } from "@/lib/posts";
import { postInputSchema, postsQuerySchema } from "@/lib/validators/post";

export async function GET(request: NextRequest) {
  try {
    const parsedQuery = postsQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams),
    );
    if (!parsedQuery.success) return validationError(parsedQuery.error);
    const { q, status, category, page, pageSize } = parsedQuery.data;
    const posts = await readPosts();
    const filtered = posts.filter((post) => {
      const matchesQuery =
        !q ||
        [post.title, post.slug, post.summary, post.author].some((value) =>
          value.toLowerCase().includes(q.toLowerCase()),
        );
      const matchesStatus =
        status === "all" ||
        (status === "active" ? post.isActive : !post.isActive);
      const matchesCategory = category === "all" || post.category === category;
      return matchesQuery && matchesStatus && matchesCategory;
    });
    const start = (page - 1) * pageSize;
    return NextResponse.json({
      items: filtered.slice(start, start + pageSize),
      total: filtered.length,
      page,
      pageSize,
    });
  } catch (error) {
    return errorResponse(error, "Không thể tải danh sách bài viết.");
  }
}

export async function POST(request: NextRequest) {
  try {
    const parsedBody = postInputSchema.safeParse(await request.json());
    if (!parsedBody.success) return validationError(parsedBody.error);
    const post = await createPost(parsedBody.data);
    return NextResponse.json(post, { status: 201 });
  } catch (error) {
    return errorResponse(error, "Không thể tạo bài viết.");
  }
}
