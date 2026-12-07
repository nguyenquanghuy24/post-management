import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost } from "@/lib/posts";

export const instant = false;

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const post = await getPost(Number((await params).id));
  if (!post) notFound();
  return (
    <main className="page-shell">
      <article
        style={{
          maxWidth: 820,
          margin: "0 auto",
          background: "white",
          padding: 32,
          borderRadius: 16,
          border: "1px solid #e5e7eb",
        }}
      >
        <Link href="/" style={{ color: "#52606d" }}>
          ← Quay lại quản lý bài viết
        </Link>
        <img
          src={post.thumbnail}
          alt=""
          style={{
            width: "100%",
            height: 280,
            objectFit: "cover",
            borderRadius: 12,
            marginTop: 24,
          }}
        />
        <p className="page-kicker" style={{ marginTop: 24 }}>
          {post.category} · {post.publishedAt}
        </p>
        <h1
          style={{
            fontSize: "clamp(30px, 5vw, 48px)",
            lineHeight: 1.1,
            margin: "10px 0 16px",
          }}
        >
          {post.title}
        </h1>
        <p style={{ color: "#667085", fontSize: 18, lineHeight: 1.6 }}>
          {post.summary}
        </p>
        <p style={{ color: "#667085" }}>
          Tác giả: {post.author} · {post.views.toLocaleString("vi-VN")} lượt xem
        </p>
      </article>
    </main>
  );
}
