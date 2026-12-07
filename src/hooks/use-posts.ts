"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { MRT_RowSelectionState } from "mantine-react-table-open";
import type { PaginationState } from "@tanstack/react-table";
import type { Post, PostInput, PostsResponse } from "@/types/post";
import {
  deletePost,
  deletePosts,
  fetchPosts,
  savePost,
  updatePostStatus,
} from "@/lib/posts-client";

const emptyResponse: PostsResponse = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 10,
};

export function usePosts() {
  const [data, setData] = useState<PostsResponse>(emptyResponse);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({});
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<number[]>([]);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query), 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  const loadPosts = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        q: search,
        status,
        category,
        page: String(pagination.pageIndex + 1),
        pageSize: String(pagination.pageSize),
      });
      try {
        setData(await fetchPosts(params, signal));
      } catch (requestError) {
        if (
          requestError instanceof DOMException &&
          requestError.name === "AbortError"
        )
          return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Đã xảy ra lỗi.",
        );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [category, pagination.pageIndex, pagination.pageSize, search, status],
  );

  useEffect(() => {
    const controller = new AbortController();
    // This effect intentionally synchronizes the server data with query state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadPosts(controller.signal);
    return () => controller.abort();
  }, [loadPosts]);

  const selectedIds = useMemo(
    () =>
      Object.keys(rowSelection)
        .filter((id) => rowSelection[id])
        .map(Number),
    [rowSelection],
  );

  const resetToFirstPage = useCallback(() => {
    setPagination((current) => ({ ...current, pageIndex: 0 }));
  }, []);

  const createOrUpdatePost = useCallback(
    async (postId: number | null, values: PostInput) => {
      await savePost(postId, values);
      await loadPosts();
    },
    [loadPosts],
  );

  const toggleStatus = useCallback(
    async (post: Post) => {
      setBusyIds((ids) => [...ids, post.id]);
      try {
        await updatePostStatus(post.id, !post.isActive);
        await loadPosts();
      } finally {
        setBusyIds((ids) => ids.filter((id) => id !== post.id));
      }
    },
    [loadPosts],
  );

  const removePosts = useCallback(
    async (ids: number[]) => {
      setDeleting(true);
      try {
        if (ids.length === 1) await deletePost(ids[0]);
        else await deletePosts(ids);
        setRowSelection({});
        const shouldGoBack =
          data.items.length === ids.length && pagination.pageIndex > 0;
        if (shouldGoBack)
          setPagination((current) => ({
            ...current,
            pageIndex: current.pageIndex - 1,
          }));
        else await loadPosts();
      } finally {
        setDeleting(false);
      }
    },
    [data.items.length, loadPosts, pagination.pageIndex],
  );

  return {
    data,
    pagination,
    setPagination,
    rowSelection,
    setRowSelection,
    query,
    setQuery,
    search,
    status,
    setStatus,
    category,
    setCategory,
    loading,
    error,
    busyIds,
    deleting,
    selectedIds,
    loadPosts,
    resetToFirstPage,
    createOrUpdatePost,
    toggleStatus,
    removePosts,
  };
}
