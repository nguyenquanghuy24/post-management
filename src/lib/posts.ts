import { promises as fs } from "node:fs";
import path from "node:path";
import { ConflictError } from "@/lib/api";
import type { Post, PostInput } from "@/types/post";

const dataPath = path.join(process.cwd(), "data", "posts.json");
let writeQueue: Promise<void> = Promise.resolve();

export async function readPosts(): Promise<Post[]> {
  const raw = await fs.readFile(dataPath, "utf8");
  return JSON.parse(raw) as Post[];
}

async function writePosts(posts: Post[]) {
  const temporaryPath = dataPath + ".tmp";
  await fs.writeFile(
    temporaryPath,
    JSON.stringify(posts, null, 2) + "\n",
    "utf8",
  );
  try {
    await fs.rename(temporaryPath, dataPath);
  } catch (error) {
    // Windows does not replace an existing destination with rename().
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      ["EEXIST", "EPERM", "ENOTEMPTY"].includes(String(error.code))
    ) {
      await fs.rm(dataPath, { force: true });
      await fs.rename(temporaryPath, dataPath);
    } else {
      throw error;
    }
  }
}

function withWriteLock<T>(operation: () => Promise<T>) {
  const result = writeQueue.then(operation);
  writeQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export async function getPost(id: number) {
  const posts = await readPosts();
  return posts.find((post) => post.id === id);
}

export async function createPost(input: PostInput): Promise<Post> {
  return withWriteLock(async () => {
    const posts = await readPosts();
    if (
      posts.some((item) => item.slug.toLowerCase() === input.slug.toLowerCase())
    ) {
      throw new ConflictError("Slug đã tồn tại.");
    }
    const post: Post = {
      ...input,
      id: posts.length ? Math.max(...posts.map((item) => item.id)) + 1 : 1,
      views: input.views ?? 0,
    };
    posts.unshift(post);
    await writePosts(posts);
    return post;
  });
}

export async function updatePost(
  id: number,
  input: PostInput,
): Promise<Post | undefined> {
  return withWriteLock(async () => {
    const posts = await readPosts();
    const index = posts.findIndex((post) => post.id === id);
    if (index === -1) return undefined;
    if (
      posts.some(
        (item, itemIndex) =>
          itemIndex !== index &&
          item.slug.toLowerCase() === input.slug.toLowerCase(),
      )
    ) {
      throw new ConflictError("Slug đã tồn tại.");
    }
    const updated = { ...posts[index], ...input, id };
    posts[index] = updated;
    await writePosts(posts);
    return updated;
  });
}

export async function deletePosts(ids: number[]) {
  return withWriteLock(async () => {
    const posts = await readPosts();
    const remaining = posts.filter((post) => !ids.includes(post.id));
    await writePosts(remaining);
    return posts.length - remaining.length;
  });
}
