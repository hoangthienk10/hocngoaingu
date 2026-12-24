import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TopicStudyWorkspace } from "@/components/TopicStudyWorkspace";
import { getAllTopics, getAllWords, getTopicById } from "@/lib/vocabulary";

interface TopicPageProps {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return getAllTopics().map((topic) => ({
    id: topic.id,
  }));
}

export async function generateMetadata({ params }: TopicPageProps) {
  const { id } = await params;
  const topic = getTopicById(id);

  if (!topic) {
    return { title: "Không tìm thấy chủ đề — LingoFlip" };
  }

  return {
    title: `${topic.title} — LingoFlip`,
    description: topic.description,
  };
}

export default async function TopicPage({ params }: TopicPageProps) {
  const { id } = await params;
  const topic = getTopicById(id);

  if (!topic) {
    notFound();
  }

  const allWords = getAllWords();

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 text-center text-slate-500">
          Đang tải bài học...
        </div>
      }
    >
      <TopicStudyWorkspace topic={topic} allWords={allWords} />
    </Suspense>
  );
}
