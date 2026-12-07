"use client";

import { useCallback, useMemo, useState } from "react";
import type { MRT_ColumnDef, MRT_TableOptions } from "mantine-react-table-open";
import {
  MantineReactTable,
  useMantineReactTable,
} from "mantine-react-table-open";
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
import { POST_CATEGORIES, type Post } from "@/types/post";
import { PostForm, type PostFormValues } from "@/components/post-form";
import { usePosts } from "@/hooks/use-posts";

export function PostsManager() {
  const posts = usePosts();
  const { toggleStatus: updatePostStatus } = posts;
  const [formOpened, setFormOpened] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<number | "bulk" | null>(
    null,
  );

  const openCreate = () => {
    setEditingPost(null);
    setFormOpened(true);
  };
  const openEdit = (post: Post) => {
    setEditingPost(post);
    setFormOpened(true);
  };

  const savePost = async (values: PostFormValues) => {
    await posts.createOrUpdatePost(editingPost?.id ?? null, values);
    setFormOpened(false);
    notifications.show({
      title: "Đã lưu",
      message: editingPost
        ? "Bài viết đã được cập nhật."
        : "Bài viết mới đã được tạo.",
      color: "green",
    });
  };

  const toggleStatus = useCallback(
    async (post: Post) => {
      try {
        await updatePostStatus(post);
        notifications.show({
          title: "Đã cập nhật",
          message: "Trạng thái bài viết đã được cập nhật.",
          color: "green",
        });
      } catch (error) {
        notifications.show({
          title: "Cập nhật thất bại",
          message: error instanceof Error ? error.message : "Vui lòng thử lại.",
          color: "red",
        });
      }
    },
    [updatePostStatus],
  );

  const confirmDelete = async () => {
    if (deleteTarget === null) return;
    const ids = deleteTarget === "bulk" ? posts.selectedIds : [deleteTarget];
    try {
      await posts.removePosts(ids);
      setDeleteTarget(null);
      notifications.show({
        title: "Đã xóa",
        message: `${ids.length} bài viết đã được xóa.`,
        color: "green",
      });
    } catch (error) {
      notifications.show({
        title: "Xóa thất bại",
        message: error instanceof Error ? error.message : "Vui lòng thử lại.",
        color: "red",
      });
    }
  };

  const columns = useMemo<MRT_ColumnDef<Post>[]>(
    () => [
      {
        accessorKey: "thumbnail",
        header: "Ảnh",
        size: 80,
        Cell: ({ cell }) => (
          <img className="thumbnail" src={String(cell.getValue())} alt="" />
        ),
      },
      {
        accessorKey: "title",
        header: "Tiêu đề",
        minSize: 220,
        Cell: ({ cell }) => (
          <Text fw={600} lineClamp={2}>
            {String(cell.getValue())}
          </Text>
        ),
      },
      {
        accessorKey: "slug",
        header: "Đường dẫn",
        Cell: ({ cell }) => (
          <span className="slug-cell">/{String(cell.getValue())}</span>
        ),
      },
      { accessorKey: "category", header: "Loại bài viết", size: 130 },
      {
        accessorKey: "summary",
        header: "Nội dung",
        minSize: 260,
        Cell: ({ cell }) => (
          <span className="summary-cell">{String(cell.getValue())}</span>
        ),
      },
      { accessorKey: "order", header: "Thứ tự", size: 80 },
      {
        accessorKey: "publishedAt",
        header: "Ngày đăng",
        size: 120,
        Cell: ({ cell }) =>
          new Date(String(cell.getValue())).toLocaleDateString("vi-VN"),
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
            disabled={posts.busyIds.includes(row.original.id)}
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
              <ActionIcon
                aria-label="Xem bài viết"
                variant="subtle"
                component="a"
                href={`/posts/${row.original.id}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <IconEye size={17} />
              </ActionIcon>
            </Tooltip>
            <Tooltip label="Sửa">
              <ActionIcon
                aria-label="Sửa bài viết"
                variant="subtle"
                onClick={() => openEdit(row.original)}
              >
                <IconEdit size={17} />
              </ActionIcon>
            </Tooltip>
            <Tooltip label="Xóa">
              <ActionIcon
                aria-label="Xóa bài viết"
                color="red"
                variant="subtle"
                onClick={() => setDeleteTarget(row.original.id)}
              >
                <IconTrash size={17} />
              </ActionIcon>
            </Tooltip>
          </Group>
        ),
      },
    ],
    [posts.busyIds, toggleStatus],
  );

  const tableOptions: MRT_TableOptions<Post> = {
    columns,
    data: posts.data.items,
    enableRowSelection: true,
    getRowId: (row) => String(row.id),
    manualPagination: true,
    rowCount: posts.data.total,
    onPaginationChange: posts.setPagination,
    onRowSelectionChange: posts.setRowSelection,
    enableColumnPinning: true,
    enableColumnFilters: false,
    enableGlobalFilter: false,
    enableSorting: false,
    initialState: { columnPinning: { right: ["actions"] } },
    state: {
      pagination: posts.pagination,
      rowSelection: posts.rowSelection,
      isLoading: posts.loading,
    },
    mantineTableContainerProps: { style: { minHeight: 430 } },
    renderTopToolbarCustomActions: () => (
      <Button
        color="red"
        variant="light"
        disabled={!posts.selectedIds.length}
        leftSection={<IconTrash size={17} />}
        onClick={() => setDeleteTarget("bulk")}
      >
        Xóa đã chọn ({posts.selectedIds.length})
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
          <p className="page-subtitle">
            Theo dõi, cập nhật và tổ chức toàn bộ nội dung bài viết của bạn.
          </p>
        </div>
        <Group>
          <Button leftSection={<IconPlus size={17} />} onClick={openCreate}>
            Thêm mới
          </Button>
          <Button
            variant="light"
            leftSection={<IconRefresh size={17} />}
            onClick={() => void posts.loadPosts()}
          >
            Làm mới
          </Button>
        </Group>
      </header>
      <Paper className="table-card" withBorder radius="lg">
        <div className="toolbar">
          <TextInput
            style={{ flex: "1 1 280px" }}
            leftSection={<IconSearch size={17} />}
            label="Tìm kiếm"
            placeholder="Tiêu đề, đường dẫn, tác giả..."
            value={posts.query}
            onChange={(event) => {
              posts.setQuery(event.currentTarget.value);
              posts.resetToFirstPage();
            }}
          />
          <Select
            w={180}
            label="Trạng thái"
            value={posts.status}
            onChange={(value) => {
              posts.setStatus(value ?? "all");
              posts.resetToFirstPage();
            }}
            data={[
              { value: "all", label: "Tất cả" },
              { value: "active", label: "Hoạt động" },
              { value: "inactive", label: "Tạm ẩn" },
            ]}
          />
          <Select
            w={180}
            label="Loại bài viết"
            value={posts.category}
            onChange={(value) => {
              posts.setCategory(value ?? "all");
              posts.resetToFirstPage();
            }}
            data={[
              { value: "all", label: "Tất cả loại" },
              ...POST_CATEGORIES.map((category) => ({
                value: category,
                label: category,
              })),
            ]}
          />
        </div>
        {posts.error ? (
          <Alert
            m="md"
            color="red"
            icon={<IconAlertCircle size={18} />}
            title="Không thể tải dữ liệu"
          >
            {posts.error}
            <Button
              mt="sm"
              size="xs"
              variant="light"
              onClick={() => void posts.loadPosts()}
            >
              Thử lại
            </Button>
          </Alert>
        ) : posts.loading && !posts.data.items.length ? (
          <Stack p="md">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} height={48} radius="sm" />
            ))}
          </Stack>
        ) : !posts.loading && !posts.data.items.length ? (
          <Text ta="center" c="dimmed" py={80}>
            Không tìm thấy bài viết phù hợp.
          </Text>
        ) : (
          <MantineReactTable table={table} />
        )}
      </Paper>
      <Modal
        opened={formOpened}
        onClose={() => setFormOpened(false)}
        title={editingPost ? "Chỉnh sửa bài viết" : "Thêm bài viết mới"}
        centered
        size="lg"
      >
        <PostForm
          initialValues={editingPost}
          onSubmit={savePost}
          onCancel={() => setFormOpened(false)}
        />
      </Modal>
      <Modal
        opened={deleteTarget !== null}
        onClose={() => !posts.deleting && setDeleteTarget(null)}
        title="Xác nhận xóa"
        centered
      >
        <Stack>
          <Text>
            Bạn có chắc muốn xóa{" "}
            {deleteTarget === "bulk"
              ? `${posts.selectedIds.length} bài viết đã chọn`
              : "bài viết này"}
            ? Hành động này không thể hoàn tác.
          </Text>
          <Group justify="flex-end">
            <Button
              type="button"
              variant="default"
              disabled={posts.deleting}
              onClick={() => setDeleteTarget(null)}
            >
              Hủy
            </Button>
            <Button
              color="red"
              loading={posts.deleting}
              onClick={() => void confirmDelete()}
            >
              Xóa
            </Button>
          </Group>
        </Stack>
      </Modal>
    </main>
  );
}
