import { KidLessonPlayer } from "@/components/KidLessonPlayer";
import { getBaseKidLessonBySlug } from "@/lib/kids-content";
import { getPublishedCustomLessonBySlugRepo } from "@/lib/server/custom-lessons-store";

interface KidLessonPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: KidLessonPageProps) {
  const { slug } = await params;
  const lesson =
    getBaseKidLessonBySlug(slug) ??
    (await getPublishedCustomLessonBySlugRepo(slug));

  if (!lesson) {
    return {
      title: "Bài học AI của bé — Tiếng anh cho bé",
    };
  }
  return {
    title: `${lesson.title} — Tiếng anh cho bé`,
    description: lesson.aiTeacherIntro,
  };
}

export default async function KidLessonPage({ params }: KidLessonPageProps) {
  const { slug } = await params;
  const staticLesson =
    getBaseKidLessonBySlug(slug) ??
    (await getPublishedCustomLessonBySlugRepo(slug)) ??
    null;

  return <KidLessonPlayer slug={slug} staticLesson={staticLesson} />;
}
