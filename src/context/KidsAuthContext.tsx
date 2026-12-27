"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { PublicUserProfile } from "@/types/admin";
import type {
  ContactType,
  KidStage,
  MascotId,
  PublicKidAccount,
} from "@/types/kids";

export interface RegisterKidInput {
  childName: string;
  parentContact: string;
  contactType: ContactType;
  verifiedAt: string;
  password: string;
  stage: KidStage;
  mascot: MascotId;
}

export interface KidProfilePatch {
  childName?: string;
  stage?: KidStage;
  mascot?: MascotId;
}

interface AuthResponse {
  ok: boolean;
  error?: string;
  account?: PublicKidAccount;
}

interface KidsAuthContextValue {
  account: PublicKidAccount | null;
  isAuthReady: boolean;
  isContactTaken: (contact: string, type: ContactType) => boolean;
  registerVerified: (input: RegisterKidInput) => Promise<AuthResponse>;
  loginWithContact: (
    contactRaw: string,
    password: string
  ) => Promise<AuthResponse>;
  quickDemoLogin: () => Promise<AuthResponse>;
  logout: () => Promise<void>;
  updateProfile: (patch: KidProfilePatch) => Promise<AuthResponse>;
  refreshSession: () => Promise<void>;
}

const KidsAuthContext = createContext<KidsAuthContextValue | null>(null);

function mapServerUserToKidAccount(user: PublicUserProfile): PublicKidAccount {
  return {
    id: user.id,
    username: user.username,
    childName: user.name,
    email: user.email,
    parentContact:
      user.contactType === "phone" && user.phone ? user.phone : user.email,
    contactType: user.contactType,
    role: user.role,
    plan: user.plan,
    status: user.status,
    estimatedLevel: user.estimatedLevel,
    completedLessonsCount: user.completedLessonsCount,
    verified: user.verified,
    verifiedAt: user.verifiedAt,
    stage: user.stage,
    mascot: user.mascot,
    createdAt: user.createdAt,
  };
}

function migrateGuestKidProgress(newUserId: string): void {
  if (typeof window === "undefined") return;
  try {
    const guestKey = "tienganhchobe_progress_v1:guest";
    const targetKey = `tienganhchobe_progress_v1:${newUserId}`;
    if (!window.localStorage.getItem(targetKey)) {
      const guestRaw = window.localStorage.getItem(guestKey);
      if (guestRaw) {
        window.localStorage.setItem(targetKey, guestRaw);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

export function KidsAuthProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<PublicKidAccount | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setAccount(null);
        return;
      }
      const data = (await res.json()) as {
        ok: boolean;
        user: PublicUserProfile | null;
      };
      setAccount(data.user ? mapServerUserToKidAccount(data.user) : null);
    } catch {
      setAccount(null);
    } finally {
      setIsAuthReady(true);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const isContactTaken = useCallback(() => {
    // Uniqueness is authoritatively validated server-side by POST /api/auth/register
    return false;
  }, []);

  const registerVerified = useCallback(
    async (input: RegisterKidInput): Promise<AuthResponse> => {
      try {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: input.childName,
            contact: input.parentContact,
            contactType: input.contactType,
            password: input.password,
            stage: input.stage,
            mascot: input.mascot,
            verifiedAt: input.verifiedAt,
          }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          user?: PublicUserProfile;
          error?: string;
        };

        if (!res.ok || !data.ok || !data.user) {
          return {
            ok: false,
            error: data.error ?? "Không thể tạo tài khoản lúc này.",
          };
        }

        migrateGuestKidProgress(data.user.id);
        const mapped = mapServerUserToKidAccount(data.user);
        setAccount(mapped);
        return { ok: true, account: mapped };
      } catch {
        return { ok: false, error: "Lỗi kết nối khi đăng ký tài khoản." };
      }
    },
    []
  );

  const loginWithContact = useCallback(
    async (contactRaw: string, password: string): Promise<AuthResponse> => {
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identifier: contactRaw,
            password,
          }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          user?: PublicUserProfile;
          error?: string;
        };

        if (!res.ok || !data.ok || !data.user) {
          return {
            ok: false,
            error: data.error ?? "Thông tin đăng nhập chưa chính xác.",
          };
        }

        const mapped = mapServerUserToKidAccount(data.user);
        setAccount(mapped);
        return { ok: true, account: mapped };
      } catch {
        return { ok: false, error: "Lỗi kết nối khi đăng nhập." };
      }
    },
    []
  );

  const quickDemoLogin = useCallback(async (): Promise<AuthResponse> => {
    return loginWithContact("0912345678", "123456");
  }, [loginWithContact]);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors
    }
    setAccount(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: KidProfilePatch): Promise<AuthResponse> => {
      try {
        const res = await fetch("/api/auth/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: patch.childName,
            stage: patch.stage,
            mascot: patch.mascot,
          }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          user?: PublicUserProfile;
          error?: string;
        };

        if (!res.ok || !data.ok || !data.user) {
          return {
            ok: false,
            error: data.error ?? "Không thể cập nhật hồ sơ.",
          };
        }

        const mapped = mapServerUserToKidAccount(data.user);
        setAccount(mapped);
        return { ok: true, account: mapped };
      } catch {
        return { ok: false, error: "Lỗi kết nối khi cập nhật hồ sơ." };
      }
    },
    []
  );

  const value = useMemo<KidsAuthContextValue>(
    () => ({
      account,
      isAuthReady,
      isContactTaken,
      registerVerified,
      loginWithContact,
      quickDemoLogin,
      logout,
      updateProfile,
      refreshSession,
    }),
    [
      account,
      isAuthReady,
      isContactTaken,
      registerVerified,
      loginWithContact,
      quickDemoLogin,
      logout,
      updateProfile,
      refreshSession,
    ]
  );

  return (
    <KidsAuthContext.Provider value={value}>
      {children}
    </KidsAuthContext.Provider>
  );
}

export function useKidsAuth(): KidsAuthContextValue {
  const ctx = useContext(KidsAuthContext);
  if (!ctx) {
    throw new Error("useKidsAuth must be used within KidsAuthProvider");
  }
  return ctx;
}
