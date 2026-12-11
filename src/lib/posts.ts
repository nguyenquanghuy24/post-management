import { promises as fs } from "node:fs";
import path from "node:path";
import type { Collection, Filter } from "mongodb";
import { ConflictError } from "@/lib/api";
import { getDatabase } from "@/lib/mongodb";
import type { Post, PostInput } from "@/types/post";

type Counter = { _id: string; sequence: number };
const dataPath = path.join(process.cwd(), "data", "posts.json");
let collectionPromise: Promise<Collection<Post>> | undefined;

async function getPostsCollection() {
  if (!collectionPromise) {
    collectionPromise = initializeCollection();
  }
  return collectionPromise;
}

async function initializeCollection() {
  const database = await getDatabase();
  const collection = database.collection<Post>("posts");
  await collection.createIndex({ id: 1 }, { unique: true });
  await collection.createIndex({ slug: 1 }, { unique: true });
  const indexes = await collection.listIndexes().toArray();
  const existingTextIndex = indexes.find(
    (index) => index.key && "_fts" in index.key,
  );
  const textIndexName = "posts_text_search";
  if (existingTextIndex && existingTextIndex.name !== textIndexName) {
    await collection.dropIndex(existingTextIndex.name);
  }
  await collection.createIndex(
    {
      title: "text",
      slug: "text",
      summary: "text",
      content: "text",
      author: "text",
    },
    { name: textIndexName },
  );

  if ((await collection.countDocuments()) === 0) {
    const raw = await fs.readFile(dataPath, "utf8");
    const sourcePosts = JSON.parse(raw) as Array<Post & { content?: string }>;
    const seededPosts = sourcePosts.map((post) => ({
      ...post,
      content: post.content ?? post.summary,
    }));
    if (seededPosts.length) {
      await collection.insertMany(seededPosts);
    }
  }

  const lastPost = await collection.findOne({}, { sort: { id: -1 } });
  if (lastPost) {
    await database
      .collection<Counter>("_counters")
      .updateOne(
        { _id: "posts" },
        { $max: { sequence: lastPost.id } },
        { upsert: true },
      );
  }
  return collection;
}

function isDuplicateKeyError(error: unknown) {
  return (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === 11000
  );
}

export async function readPosts(): Promise<Post[]> {
  const collection = await getPostsCollection();
  return collection
    .find({}, { projection: { _id: 0 } })
    .sort({ order: 1, id: -1 })
    .toArray();
}

export async function searchPosts({
  q,
  status,
  category,
  page,
  pageSize,
}: {
  q: string;
  status: "all" | "active" | "inactive";
  category: "all" | Post["category"];
  page: number;
  pageSize: number;
}) {
  const collection = await getPostsCollection();
  const filter: Filter<Post> = {};
  if (q) filter.$text = { $search: q };
  if (status !== "all") filter.isActive = status === "active";
  if (category !== "all") filter.category = category;

  const [items, total] = await Promise.all([
    collection
      .find(filter, { projection: { _id: 0 } })
      .sort({ order: 1, id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .toArray(),
    collection.countDocuments(filter),
  ]);
  return { items, total, page, pageSize };
}

export async function getPost(id: number) {
  const collection = await getPostsCollection();
  return collection.findOne({ id }, { projection: { _id: 0 } });
}

async function getNextId() {
  const database = await getDatabase();
  const counter = await database
    .collection<Counter>("_counters")
    .findOneAndUpdate(
      { _id: "posts" },
      { $inc: { sequence: 1 } },
      { upsert: true, returnDocument: "after" },
    );
  return counter?.sequence ?? 1;
}

export async function createPost(input: PostInput): Promise<Post> {
  const collection = await getPostsCollection();
  const post: Post = {
    ...input,
    id: await getNextId(),
    views: input.views ?? 0,
  };
  try {
    await collection.insertOne(post);
    return post;
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ConflictError("Slug đã tồn tại.");
    }
    throw error;
  }
}

export async function updatePost(
  id: number,
  input: PostInput,
): Promise<Post | undefined> {
  const collection = await getPostsCollection();
  const current = await collection.findOne({ id }, { projection: { _id: 0 } });
  if (!current) return undefined;
  const updated: Post = { ...current, ...input, id };
  try {
    await collection.replaceOne({ id }, updated);
    return updated;
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ConflictError("Slug đã tồn tại.");
    }
    throw error;
  }
}

export async function deletePosts(ids: number[]) {
  const collection = await getPostsCollection();
  const result = await collection.deleteMany({ id: { $in: ids } });
  return result.deletedCount;
}
