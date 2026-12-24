import { notFound } from "next/navigation";
import { LessonStudioClient } from "@/components/LessonStudioClient";
import { getAllLessons, getLessonBySlug } from "@/lib/content";

interface LessonPageProps {
  params: Promise<{ "lesson-slug": string }>;
}

export function generateStaticParams() {
  return getAllLessons().map((lesson) => ({
    "lesson-slug": lesson.slug,
  }));
}

export async function generateMetadata({ params }: LessonPageProps) {
  const resolved = await params;
  const lesson = getLessonBySlug(resolved["lesson-slug"]);
  if (!lesson) return { title: "Không tìm thấy bài học — LingoFlip" };
  return {
    title: `${lesson.title} (${lesson.level}) — LingoFlip`,
    description: lesson.objective,
  };
}

export default async function LessonDetailPage({ params }: LessonPageProps) {
  const resolved = await params;
  const lesson = getLessonBySlug(resolved["lesson-slug"]);
  if (!lesson) {
    notFound();
  }

  const nextLesson = lesson.nextLessonSlug
    ? getLessonBySlug(lesson.nextLessonSlug) ?? null
    : null;

  return <LessonStudioClient lesson={lesson} nextLesson={nextLesson} />;
}
