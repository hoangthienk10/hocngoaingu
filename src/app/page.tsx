import { LandingPage } from "@/components/LandingPage";
import { getAllLessons, getAllTracks, getLessonBySlug } from "@/lib/content";

export default function HomePage() {
  const tracks = getAllTracks();
  const lessons = getAllLessons();
  const sampleAudioLesson =
    getLessonBySlug("hop-nhom-cap-nhat-tien-do") ?? lessons[0];

  return (
    <LandingPage
      tracks={tracks}
      previewLessons={lessons}
      sampleAudioLesson={sampleAudioLesson}
    />
  );
}
