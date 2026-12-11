"use client";

/* eslint-disable react-hooks/refs -- the register callback runs on input, not during render. */

import { useEffect, useRef } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Group,
  Image as MantineImage,
  NumberInput,
  Paper,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
  Textarea,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { POST_CATEGORIES, type Post } from "@/types/post";

const schema = z.object({
  thumbnail: z.string().url("Ảnh phải là một URL hợp lệ."),
  title: z.string().min(3, "Tiêu đề cần ít nhất 3 ký tự."),
  slug: z
    .string()
    .min(3, "Đường dẫn cần ít nhất 3 ký tự.")
    .regex(
      /^[a-z0-9-]+$/,
      "Đường dẫn chỉ dùng chữ thường, số và dấu gạch ngang.",
    ),
  summary: z.string().min(10, "Nội dung tóm tắt cần ít nhất 10 ký tự."),
  content: z.string().min(10, "Nội dung bài viết cần ít nhất 10 ký tự."),
  category: z.enum(POST_CATEGORIES),
  order: z.number().int().min(0),
  publishedAt: z.string().min(1, "Vui lòng chọn ngày đăng."),
  author: z.string().min(2, "Vui lòng nhập người viết."),
  isActive: z.boolean(),
});

export type PostFormValues = z.infer<typeof schema>;

function getLocalDate() {
  const now = new Date();
  const localTime = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return localTime.toISOString().slice(0, 10);
}

function getDefaultValues(): PostFormValues {
  return {
    thumbnail:
      "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1200&q=85",
    title: "",
    slug: "",
    summary: "",
    content: "",
    category: "Tin tức",
    order: 1,
    publishedAt: getLocalDate(),
    author: "",
    isActive: true,
  };
}

function createSlug(title: string) {
  return title
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function PostForm({
  initialValues,
  onSubmit,
  onCancel,
}: {
  initialValues: Post | null;
  onSubmit: (values: PostFormValues) => Promise<void>;
  onCancel: () => void;
}) {
  const slugManuallyEdited = useRef(false);
  const form = useForm<PostFormValues>({
    resolver: zodResolver(schema),
    defaultValues: getDefaultValues(),
  });
  const title = useWatch({ control: form.control, name: "title" });
  const thumbnail = useWatch({ control: form.control, name: "thumbnail" });

  useEffect(() => {
    if (!slugManuallyEdited.current) {
      form.setValue("slug", createSlug(title ?? ""), { shouldValidate: true });
    }
  }, [form, title]);

  useEffect(() => {
    // Existing posts keep their saved slug until the user edits it explicitly.
    slugManuallyEdited.current = Boolean(initialValues);
    form.reset(
      initialValues
        ? {
            thumbnail: initialValues.thumbnail,
            title: initialValues.title,
            slug: initialValues.slug,
            summary: initialValues.summary,
            content: initialValues.content,
            category: initialValues.category,
            order: initialValues.order,
            publishedAt: initialValues.publishedAt,
            author: initialValues.author,
            isActive: initialValues.isActive,
          }
        : getDefaultValues(),
    );
  }, [form, initialValues]);

  const submit = async (values: PostFormValues) => {
    try {
      await onSubmit(values);
      form.reset(getDefaultValues());
    } catch (error) {
      notifications.show({
        title: "Lưu thất bại",
        message: error instanceof Error ? error.message : "Vui lòng thử lại.",
        color: "red",
      });
    }
  };

  return (
    <form onSubmit={(event) => void form.handleSubmit(submit)(event)}>
      <Stack>
        <TextInput
          label="Tiêu đề"
          withAsterisk
          {...form.register("title")}
          error={form.formState.errors.title?.message}
        />
        <TextInput
          label="Đường dẫn"
          withAsterisk
          leftSection="/"
          {...form.register("slug", {
            onChange: () => {
              slugManuallyEdited.current = true;
            },
          })}
          error={form.formState.errors.slug?.message}
        />
        <TextInput
          label="Ảnh thumbnail"
          withAsterisk
          {...form.register("thumbnail")}
          error={form.formState.errors.thumbnail?.message}
        />
        <Paper withBorder p="xs" radius="sm">
          <Text size="sm" fw={600} mb="xs">
            Xem trước thumbnail
          </Text>
          <MantineImage
            src={thumbnail || null}
            alt="Xem trước thumbnail bài viết"
            h={160}
            fit="contain"
            radius="sm"
            fallbackSrc="https://placehold.co/640x360/e8edf5/667085?text=Thumbnail"
          />
        </Paper>
        <Textarea
          label="Nội dung tóm tắt"
          withAsterisk
          minRows={3}
          {...form.register("summary")}
          error={form.formState.errors.summary?.message}
        />
        <Textarea
          label="Nội dung bài viết"
          withAsterisk
          minRows={8}
          {...form.register("content")}
          error={form.formState.errors.content?.message}
        />

        <Group grow align="flex-start">
          <Controller
            control={form.control}
            name="category"
            render={({ field, fieldState }) => (
              <Select
                label="Loại bài viết"
                withAsterisk
                allowDeselect={false}
                value={field.value}
                onChange={(value) => field.onChange(value)}
                data={POST_CATEGORIES.map((category) => ({
                  value: category,
                  label: category,
                }))}
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={form.control}
            name="order"
            render={({ field, fieldState }) => (
              <NumberInput
                label="Thứ tự"
                min={0}
                allowDecimal={false}
                value={field.value}
                onChange={(value) => field.onChange(Number(value) || 0)}
                error={fieldState.error?.message}
              />
            )}
          />
        </Group>

        <Group grow align="flex-start">
          <TextInput
            label="Ngày đăng"
            type="date"
            withAsterisk
            {...form.register("publishedAt")}
            error={form.formState.errors.publishedAt?.message}
          />
          <TextInput
            label="Người viết"
            withAsterisk
            {...form.register("author")}
            error={form.formState.errors.author?.message}
          />
        </Group>

        <Controller
          control={form.control}
          name="isActive"
          render={({ field }) => (
            <Switch
              label="Hoạt động"
              checked={field.value}
              onChange={(event) => field.onChange(event.currentTarget.checked)}
            />
          )}
        />
        <Group justify="flex-end" mt="sm">
          <Button type="button" variant="default" onClick={onCancel}>
            Hủy
          </Button>
          <Button type="submit" loading={form.formState.isSubmitting}>
            Lưu bài viết
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
