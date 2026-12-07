"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { MRT_ColumnDef, MRT_RowSelectionState, MRT_TableOptions } from "mantine-react-table-open";
import { MantineReactTable, useMantineReactTable } from "mantine-react-table-open";
import {
  ActionIcon,
  Alert,
  Button,
  Group,
  Modal,
  Paper,
  Select,
  Skeleton,
  Stack,
  Switch,
  Text,
  TextInput,
  Title,
  Tooltip,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconAlertCircle,
  IconEdit,
  IconEye,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconTrash,
} from "@tabler/icons-react";
import type { PaginationState } from "@tanstack/react-table";
import type { Post, PostsResponse } from "@/types/post";
import { PostForm, type PostFormValues } from "@/components/post-form";

const emptyResponse: PostsResponse = { items: [], total: 0, page: 1, pageSize: 10 };

export function PostsManager() {
  const [data, setData] = useState<PostsResponse>(emptyResponse);
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
  const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({});
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpened, setFormOpened] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<number | "bulk" | null>(null);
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
        const response = await fetch(`/api/posts?${params}`, { cache: "no-store", signal });
        if (!response.ok) throw new Error("Không thể tải danh sách bài viết.");
        setData((await response.json()) as PostsResponse);
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === "AbortError") return;
        setError(requestError instanceof Error ? requestError.message : "Đã xảy ra lỗi.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [category, pagination.pageIndex, pagination.pageSize, search, status],
  );

  useEffect(() => {
    const controller = new AbortController();
    // This effect intentionally starts the server synchronization when query state changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadPosts(controller.signal);
    return () => controller.abort();
  }, [loadPosts]);

  const selectedIds = useMemo(
    () => Object.keys(rowSelection).filter((id) => rowSelection[id]).map(Number),
    [rowSelection],
  );

  const resetToFirstPage = () => {
    setPagination((current) => ({ ...current, pageIndex: 0 }));
  };

  const savePost = async (values: PostFormValues) => {
    const response = await fetch(editingPost ? `/api/posts/${editingPost.id}` : "/api/posts", {
      method: editingPost ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    if (!response.ok) throw new Error("Không thể lưu bài viết.");

    setFormOpened(false);
    notifications.show({
      title: "Đã lưu",
      message: editingPost ? "Bài viết đã được cập nhật." : "Bài viết mới đã được tạo.",
      color: "green",
    });
    await loadPosts();
  };

  const toggleStatus = useCallback(async (post: Post) => {
    setBusyIds((ids) => [...ids, post.id]);
    try {
      const response = await fetch(`/api/posts/${post.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !post.isActive }),
      });
      if (!response.ok) throw new Error();

      // Reloading also keeps the filtered rows and total count in sync.
      await loadPosts();
      notifications.show({ title: "Đã cập nhật", message: "Trạng thái bài viết đã được cập nhật.", color: "green" });
    } catch {
      notifications.show({ title: "Cập nhật thất bại", message: "Vui lòng thử lại.", color: "red" });
    } finally {
      setBusyIds((ids) => ids.filter((id) => id !== post.id));
    }
  }, [loadPosts]);

  const confirmDelete = async () => {
    if (deleteTarget === null) return;
    const ids = deleteTarget === "bulk" ? selectedIds : [deleteTarget];
    const isBulk = deleteTarget === "bulk";
    setDeleting(true);

    try {
      const response = await fetch(isBulk ? "/api/posts/bulk-delete" : `/api/posts/${ids[0]}`, {
        method: isBulk ? "POST" : "DELETE",
        headers: isBulk ? { "Content-Type": "application/json" } : undefined,
        body: isBulk ? JSON.stringify({ ids }) : undefined,
      });
      if (!response.ok) throw new Error("Không thể xóa bài viết.");

      setDeleteTarget(null);
      setRowSelection({});
      const shouldGoBack = data.items.length === ids.length && pagination.pageIndex > 0;
      if (shouldGoBack) {
        // The pagination effect performs the only reload after changing page.
        setPagination((current) => ({ ...current, pageIndex: current.pageIndex - 1 }));
      } else {
        await loadPosts();
      }
      notifications.show({ title: "Đã xóa", message: `${ids.length} bài viết đã được xóa.`, color: "green" });
    } catch (deleteError) {
      notifications.show({
        title: "Xóa thất bại",
        message: deleteError instanceof Error ? deleteError.message : "Vui lòng thử lại.",
        color: "red",
      });
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo<MRT_ColumnDef<Post>[]>(
    () => [
      {
        accessorKey: "thumbnail",
        header: "Ảnh",
        size: 80,
        Cell: ({ cell }) => <img className="thumbnail" src={String(cell.getValue())} alt="" />,
      },
      {
        accessorKey: "title",
        header: "Tiêu đề",
        minSize: 220,
        Cell: ({ cell }) => <Text fw={600} lineClamp={2}>{String(cell.getValue())}</Text>,
      },
      {
        accessorKey: "slug",
        header: "Đường dẫn",
        Cell: ({ cell }) => <span className="slug-cell">/{String(cell.getValue())}</span>,
      },
      { accessorKey: "category", header: "Loại bài viết", size: 130 },
      {
        accessorKey: "summary",
        header: "Nội dung",
        minSize: 260,
        Cell: ({ cell }) => <span className="summary-cell">{String(cell.getValue())}</span>,
      },
      { accessorKey: "order", header: "Thứ tự", size: 80 },
      {
        accessorKey: "publishedAt",
        header: "Ngày đăng",
        size: 120,
        Cell: ({ cell }) => new Date(String(cell.getValue())).toLocaleDateString("vi-VN"),
      },
      { accessorKey: "author", header: "Người viết", size: 120 },
      {
        accessorKey: "views",
        header: "Lượt xem",
        size: 100,
        Cell: ({ cell }) => Number(cell.getValue()).toLocaleString("vi-VN"),
      },
      {
        accessorKey: "isActive",
        header: "Trạng thái",
        size: 130,
        Cell: ({ row }) => (
          <Switch
            checked={row.original.isActive}
            disabled={busyIds.includes(row.original.id)}
            onChange={() => void toggleStatus(row.original)}
            label={row.original.isActive ? "Hoạt động" : "Tạm ẩn"}
          />
        ),
      },
      {
        id: "actions",
        header: "Thao tác",
        size: 130,
        enablePinning: true,
        Cell: ({ row }) => (
          <Group gap={4} wrap="nowrap">
            <Tooltip label="Xem">
              <ActionIcon aria-label="Xem bài viết" variant="subtle" component="a" href={`/posts/${row.original.id}`} target="_blank" rel="noopener noreferrer"><IconEye size={17} /></ActionIcon>
            </Tooltip>
            <Tooltip label="Sửa">
              <ActionIcon aria-label="Sửa bài viết" variant="subtle" onClick={() => { setEditingPost(row.original); setFormOpened(true); }}><IconEdit size={17} /></ActionIcon>
            </Tooltip>
            <Tooltip label="Xóa">
              <ActionIcon aria-label="Xóa bài viết" color="red" variant="subtle" onClick={() => setDeleteTarget(row.original.id)}><IconTrash size={17} /></ActionIcon>
            </Tooltip>
          </Group>
        ),
      },
    ],
    [busyIds, toggleStatus],
  );

  const tableOptions: MRT_TableOptions<Post> = {
    columns,
    data: data.items,
    enableRowSelection: true,
    getRowId: (row) => String(row.id),
    manualPagination: true,
    rowCount: data.total,
    onPaginationChange: setPagination,
    onRowSelectionChange: setRowSelection,
    enableColumnPinning: true,
    enableColumnFilters: false,
    enableGlobalFilter: false,
    enableSorting: false,
    initialState: { columnPinning: { right: ["actions"] } },
    state: { pagination, rowSelection, isLoading: loading },
    mantineTableContainerProps: { style: { minHeight: 430 } },
    renderTopToolbarCustomActions: () => (
      <Button color="red" variant="light" disabled={!selectedIds.length} leftSection={<IconTrash size={17} />} onClick={() => setDeleteTarget("bulk")}>
        Xóa đã chọn ({selectedIds.length})
      </Button>
    ),
  };
  const table = useMantineReactTable(tableOptions);

  return (
    <main className="page-shell">
      <header className="page-header">
        <div>
          <div className="page-kicker">Content workspace</div>
          <Title className="page-title">Quản lý bài viết</Title>
          <p className="page-subtitle">Theo dõi, cập nhật và tổ chức toàn bộ nội dung bài viết của bạn.</p>
        </div>
        <Group>
          <Button leftSection={<IconPlus size={17} />} onClick={() => { setEditingPost(null); setFormOpened(true); }}>Thêm mới</Button>
          <Button variant="light" leftSection={<IconRefresh size={17} />} onClick={() => void loadPosts()}>Làm mới</Button>
        </Group>
      </header>

      <Paper className="table-card" withBorder radius="lg">
        <div className="toolbar">
          <TextInput
            style={{ flex: "1 1 280px" }}
            leftSection={<IconSearch size={17} />}
            label="Tìm kiếm"
            placeholder="Tiêu đề, đường dẫn, tác giả..."
            value={query}
            onChange={(event) => { setQuery(event.currentTarget.value); resetToFirstPage(); }}
          />
          <Select w={180} label="Trạng thái" value={status} onChange={(value) => { setStatus(value ?? "all"); resetToFirstPage(); }} data={[{ value: "all", label: "Tất cả" }, { value: "active", label: "Hoạt động" }, { value: "inactive", label: "Tạm ẩn" }]} />
          <Select w={180} label="Loại bài viết" value={category} onChange={(value) => { setCategory(value ?? "all"); resetToFirstPage(); }} data={[{ value: "all", label: "Tất cả loại" }, "Tin tức", "Đánh giá", "Khuyến mãi"]} />
        </div>

        {error ? (
          <Alert m="md" color="red" icon={<IconAlertCircle size={18} />} title="Không thể tải dữ liệu">
            {error}<Button mt="sm" size="xs" variant="light" onClick={() => void loadPosts()}>Thử lại</Button>
          </Alert>
        ) : loading && !data.items.length ? (
          <Stack p="md">{Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} height={48} radius="sm" />)}</Stack>
        ) : !loading && !data.items.length ? (
          <Text ta="center" c="dimmed" py={80}>Không tìm thấy bài viết phù hợp.</Text>
        ) : <MantineReactTable table={table} />}
      </Paper>

      <Modal opened={formOpened} onClose={() => setFormOpened(false)} title={editingPost ? "Chỉnh sửa bài viết" : "Thêm bài viết mới"} centered size="lg">
        <PostForm initialValues={editingPost} onSubmit={savePost} onCancel={() => setFormOpened(false)} />
      </Modal>
      <Modal opened={deleteTarget !== null} onClose={() => !deleting && setDeleteTarget(null)} title="Xác nhận xóa" centered>
        <Stack>
          <Text>Bạn có chắc muốn xóa {deleteTarget === "bulk" ? `${selectedIds.length} bài viết đã chọn` : "bài viết này"}? Hành động này không thể hoàn tác.</Text>
          <Group justify="flex-end"><Button type="button" variant="default" disabled={deleting} onClick={() => setDeleteTarget(null)}>Hủy</Button><Button color="red" loading={deleting} onClick={() => void confirmDelete()}>Xóa</Button></Group>
        </Stack>
      </Modal>
    </main>
  );
}
