export type AnnouncementVariant = "info" | "promo" | "warning" | "celebration";

export type AnnouncementAudience = "all" | "logged_in" | "free" | "pro" | "vip";

export interface AnnouncementRecord {
  id: string;
  title: string;
  message: string;
  variant: AnnouncementVariant;
  targetAudience: AnnouncementAudience;
  ctaLabel: string | null;
  ctaUrl: string | null;
  isActive: boolean;
  createdBy: string | null;
  createdAt: string;
  expiresAt: string | null;
}

export interface CreateAnnouncementInput {
  title: string;
  message: string;
  variant?: AnnouncementVariant;
  targetAudience?: AnnouncementAudience;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  isActive?: boolean;
  expiresInHours?: number | null;
}
