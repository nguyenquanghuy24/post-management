import type { Post, PostInput, PostsResponse } from "@/types/post";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    throw new Error(payload?.error?.message ?? "Yêu cầu không thành công.");
  }
  return (await response.json()) as T;
}

export function fetchPosts(params: URLSearchParams, signal?: AbortSignal) {
  return request<PostsResponse>(`/api/posts?${params}`, {
    cache: "no-store",
    signal,
  });
}

export function savePost(postId: number | null, values: PostInput) {
  return request<Post>(postId ? `/api/posts/${postId}` : "/api/posts", {
    method: postId ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
}

export function updatePostStatus(postId: number, isActive: boolean) {
  return request<Post>(`/api/posts/${postId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isActive }),
  });
}

export function deletePost(postId: number) {
  return request<{ ok: true }>(`/api/posts/${postId}`, { method: "DELETE" });
}

export function deletePosts(postIds: number[]) {
  return request<{ ok: true; deleted: number }>("/api/posts/bulk-delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids: postIds }),
  });
}
