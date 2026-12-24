import { notFound } from "next/navigation";
import { TrackDetailClient } from "@/components/TrackDetailClient";
import {
  getAllLessons,
  getAllTracks,
  getTrackBySlug,
} from "@/lib/content";

interface TrackPageProps {
  params: Promise<{ "track-slug": string }>;
}

export function generateStaticParams() {
  return getAllTracks().map((track) => ({
    "track-slug": track.slug,
  }));
}

export async function generateMetadata({ params }: TrackPageProps) {
  const resolved = await params;
  const track = getTrackBySlug(resolved["track-slug"]);
  if (!track) return { title: "Không tìm thấy lộ trình — LingoFlip" };
  return {
    title: `${track.title} — Lộ trình LingoFlip`,
    description: track.goal,
  };
}

export default async function TrackDetailPage({ params }: TrackPageProps) {
  const resolved = await params;
  const track = getTrackBySlug(resolved["track-slug"]);
  if (!track) {
    notFound();
  }

  const lessons = getAllLessons();
  return <TrackDetailClient track={track} lessons={lessons} />;
}
