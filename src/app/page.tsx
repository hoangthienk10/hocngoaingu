import { KidsHomeClient } from "@/components/KidsHomeClient";
import { getBaseKidLessons } from "@/lib/kids-content";

export default function HomePage() {
  const baseLessons = getBaseKidLessons();
  return <KidsHomeClient baseLessons={baseLessons} />;
}
