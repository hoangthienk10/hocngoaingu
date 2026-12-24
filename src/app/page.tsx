import { LandingPage } from "@/components/LandingPage";
import { getAllLessons, getAllTracks } from "@/lib/content";

export default function HomePage() {
  const tracks = getAllTracks();
  const lessons = getAllLessons();
  const sampleAudioLesson = lessons[0];

  return (
    <LandingPage
      tracks={tracks}
      previewLessons={lessons}
      sampleAudioLesson={sampleAudioLesson}
    />
  );
}
