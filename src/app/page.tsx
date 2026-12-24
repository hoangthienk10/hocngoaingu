import { HomeDashboard } from "@/components/HomeDashboard";
import { getAllTopics } from "@/lib/vocabulary";

export default function HomePage() {
  const topics = getAllTopics();

  return <HomeDashboard topics={topics} />;
}
