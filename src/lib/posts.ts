import { promises as fs } from "node:fs";
import path from "node:path";
import type { Post, PostInput } from "@/types/post";

const dataPath = path.join(process.cwd(), "data", "posts.json");

export async function readPosts(): Promise<Post[]> {
  const raw = await fs.readFile(dataPath, "utf8");
  return JSON.parse(raw) as Post[];
}

async function writePosts(posts: Post[]) {
  await fs.writeFile(dataPath, `${JSON.stringify(posts, null, 2)}\n`, "utf8");
}

export async function getPost(id: number) {
  const posts = await readPosts();
  return posts.find((post) => post.id === id);
}

export async function createPost(input: PostInput): Promise<Post> {
  const posts = await readPosts();
  const post: Post = {
    ...input,
    id: posts.length ? Math.max(...posts.map((item) => item.id)) + 1 : 1,
    views: input.views ?? 0,
  };
  posts.unshift(post);
  await writePosts(posts);
  return post;
}

export async function updatePost(id: number, input: PostInput): Promise<Post | undefined> {
  const posts = await readPosts();
  const index = posts.findIndex((post) => post.id === id);
  if (index === -1) return undefined;
  const updated = { ...posts[index], ...input, id };
  posts[index] = updated;
  await writePosts(posts);
  return updated;
}

export async function deletePosts(ids: number[]) {
  const posts = await readPosts();
  const remaining = posts.filter((post) => !ids.includes(post.id));
  await writePosts(remaining);
  return posts.length - remaining.length;
}
