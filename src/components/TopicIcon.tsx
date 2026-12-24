import {
  BookOpen,
  Briefcase,
  Globe,
  MessageCircle,
  Plane,
  Sparkles,
} from "lucide-react";

interface TopicIconProps {
  name: string;
  className?: string;
}

export function TopicIcon({ name, className = "w-6 h-6" }: TopicIconProps) {
  switch (name) {
    case "message":
      return <MessageCircle className={className} />;
    case "briefcase":
      return <Briefcase className={className} />;
    case "plane":
      return <Plane className={className} />;
    case "globe":
      return <Globe className={className} />;
    case "sparkles":
      return <Sparkles className={className} />;
    default:
      return <BookOpen className={className} />;
  }
}
