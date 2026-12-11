export const POST_CATEGORIES = ["Tin tức", "Đánh giá", "Khuyến mãi"] as const;
export type PostCategory = (typeof POST_CATEGORIES)[number];

export interface Post {
  id: number;
  thumbnail: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  category: PostCategory;
  order: number;
  publishedAt: string;
  author: string;
  views: number;
  isActive: boolean;
}

export interface PostInput extends Omit<Post, "id" | "views"> {
  views?: number;
}

export interface PostsResponse {
  items: Post[];
  total: number;
  page: number;
  pageSize: number;
}
