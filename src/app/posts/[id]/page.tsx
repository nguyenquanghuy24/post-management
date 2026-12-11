import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Anchor,
  Badge,
  Container,
  Divider,
  Group,
  Image as MantineImage,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { getPost } from "@/lib/posts";

export const instant = false;

type PageProps = { params: Promise<{ id: string }> };

function getPostId(value: string) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function formatPublishedDate(value: string) {
  return new Date(value + "T00:00:00").toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const id = getPostId((await params).id);
  const post = id === null ? undefined : await getPost(id);

  if (!post) {
    return {
      title: "Không tìm thấy bài viết | Quản lý bài viết",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: post.title,
    description: post.summary,
    openGraph: {
      title: post.title,
      description: post.summary,
      type: "article",
      publishedTime: post.publishedAt,
      authors: [post.author],
      images: [{ url: post.thumbnail, alt: post.title }],
    },
  };
}

export default async function PostDetailPage({ params }: PageProps) {
  const id = getPostId((await params).id);
  const post = id === null ? undefined : await getPost(id);
  if (!post) notFound();

  return (
    <main className="page-shell">
      <Container size={820} px="md">
        <Stack gap="md">
          <Anchor component={Link} href="/" c="dimmed" underline="hover">
            ← Quay lại quản lý bài viết
          </Anchor>
          <Paper withBorder radius="lg" p={{ base: "md", sm: "xl" }}>
            <Stack gap="lg">
              <MantineImage
                src={post.thumbnail}
                alt={post.title}
                h={{ base: 220, sm: 360 }}
                radius="md"
                fit="cover"
                fallbackSrc="https://placehold.co/1200x675/e8edf5/667085?text=Thumbnail"
              />
              <Group gap="xs">
                <Badge variant="light">{post.category}</Badge>
                <Text size="sm" c="dimmed">
                  {formatPublishedDate(post.publishedAt)}
                </Text>
              </Group>
              <Title order={1} size="clamp(30px, 5vw, 48px)" lh={1.1}>
                {post.title}
              </Title>
              <Text size="lg" c="dimmed" lh={1.6}>
                {post.summary}
              </Text>
              <Text style={{ whiteSpace: "pre-wrap" }} lh={1.7}>
                {post.content}
              </Text>
              <Divider />
              <Text size="sm" c="dimmed">
                Tác giả: {post.author} · {post.views.toLocaleString("vi-VN")}{" "}
                lượt xem
              </Text>
            </Stack>
          </Paper>
        </Stack>
      </Container>
    </main>
  );
}
