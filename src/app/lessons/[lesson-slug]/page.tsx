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

  const allLessons = getAllLessons();
  const trackLessons = allLessons
    .filter((l) => l.trackSlug === lesson.trackSlug)
    .sort((a, b) => a.orderInTrack - b.orderInTrack);
  const currentIdx = trackLessons.findIndex((l) => l.slug === lesson.slug);
  const prevLesson = currentIdx > 0 ? trackLessons[currentIdx - 1] : null;
  const nextLesson = lesson.nextLessonSlug
    ? getLessonBySlug(lesson.nextLessonSlug) ?? null
    : currentIdx >= 0 && currentIdx + 1 < trackLessons.length
    ? trackLessons[currentIdx + 1]
    : null;

  return (
    <LessonStudioClient
      lesson={lesson}
      allLessons={allLessons}
      nextLesson={nextLesson}
      prevLesson={prevLesson}
    />
  );
}
