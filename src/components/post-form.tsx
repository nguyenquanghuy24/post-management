"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Group, Select, Stack, TextInput, Textarea, NumberInput, Switch } from "@mantine/core";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { Post } from "@/types/post";

const schema = z.object({
  thumbnail: z.string().url("Ảnh phải là một URL hợp lệ."),
  title: z.string().min(3, "Tiêu đề cần ít nhất 3 ký tự."),
  slug: z.string().min(3, "Đường dẫn cần ít nhất 3 ký tự.").regex(/^[a-z0-9-]+$/, "Đường dẫn chỉ dùng chữ thường, số và dấu gạch ngang."),
  summary: z.string().min(10, "Nội dung tóm tắt cần ít nhất 10 ký tự."),
  category: z.enum(["Tin tức", "Đánh giá", "Khuyến mãi"]),
  order: z.number().int().min(0),
  publishedAt: z.string().min(1, "Vui lòng chọn ngày đăng."),
  author: z.string().min(2, "Vui lòng nhập người viết."),
  isActive: z.boolean(),
});

export type PostFormValues = z.infer<typeof schema>;

const defaults: PostFormValues = { thumbnail: "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=160&q=80", title: "", slug: "", summary: "", category: "Tin tức", order: 1, publishedAt: new Date().toISOString().slice(0, 10), author: "", isActive: true };

export function PostForm({ initialValues, onSubmit, onCancel }: { initialValues: Post | null; onSubmit: (values: PostFormValues) => Promise<void>; onCancel: () => void }) {
  const form = useForm<PostFormValues>({ resolver: zodResolver(schema), defaultValues: defaults });
  useEffect(() => {
    form.reset(initialValues ? { thumbnail: initialValues.thumbnail, title: initialValues.title, slug: initialValues.slug, summary: initialValues.summary, category: initialValues.category, order: initialValues.order, publishedAt: initialValues.publishedAt, author: initialValues.author, isActive: initialValues.isActive } : defaults);
  }, [form, initialValues]);
  const submit = async (values: PostFormValues) => { await onSubmit(values); form.reset(defaults); };
  return <form onSubmit={(event) => void form.handleSubmit(submit)(event)}><Stack>
    <TextInput label="Tiêu đề" withAsterisk {...form.register("title")} error={form.formState.errors.title?.message} />
    <TextInput label="Đường dẫn" withAsterisk leftSection="/" {...form.register("slug")} error={form.formState.errors.slug?.message} />
    <TextInput label="Ảnh thumbnail" withAsterisk {...form.register("thumbnail")} error={form.formState.errors.thumbnail?.message} />
    <Textarea label="Nội dung tóm tắt" withAsterisk minRows={3} {...form.register("summary")} error={form.formState.errors.summary?.message} />
    <Group grow align="flex-start"><Select label="Loại bài viết" withAsterisk value={form.watch("category")} onChange={(value) => form.setValue("category", value as PostFormValues["category"], { shouldValidate: true })} data={["Tin tức", "Đánh giá", "Khuyến mãi"]} error={form.formState.errors.category?.message} /><NumberInput label="Thứ tự" min={0} value={form.watch("order")} onChange={(value) => form.setValue("order", Number(value) || 0)} error={form.formState.errors.order?.message} /></Group>
    <Group grow align="flex-start"><TextInput label="Ngày đăng" type="date" withAsterisk {...form.register("publishedAt")} error={form.formState.errors.publishedAt?.message} /><TextInput label="Người viết" withAsterisk {...form.register("author")} error={form.formState.errors.author?.message} /></Group>
    <Switch label="Hoạt động" checked={form.watch("isActive")} onChange={(event) => form.setValue("isActive", event.currentTarget.checked)} />
    <Group justify="flex-end" mt="sm"><Button variant="default" onClick={onCancel}>Hủy</Button><Button type="submit" loading={form.formState.isSubmitting}>Lưu bài viết</Button></Group>
  </Stack></form>;
}
