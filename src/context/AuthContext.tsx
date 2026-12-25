"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { generateRandomId, generateSalt, hashPassword } from "@/lib/crypto";
import type {
  AudienceGroup,
  AvatarColor,
  CoverTheme,
  EnglishLevel,
  PublicUser,
  UserAccount,
  UserRole,
} from "@/types/user";

const ACCOUNTS_KEY = "lingoflip_accounts_v2";
const SESSION_KEY = "lingoflip_session_v1";
const AUTH_SYNC_EVENT = "lingoflip-auth-updated";
const SEED_DONE_KEY = "lingoflip_seed_accounts_v2";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  audienceGroup: AudienceGroup;
  level: EnglishLevel;
  dailyGoal: number;
  avatarColor?: AvatarColor;
  migrateGuestProgress?: boolean;
}

export interface ProfilePatch {
  name?: string;
  audienceGroup?: AudienceGroup;
  level?: EnglishLevel;
  dailyGoal?: number;
  headline?: string;
  bio?: string;
  interests?: string[];
  avatarColor?: AvatarColor;
  coverTheme?: CoverTheme;
}

interface AuthResult {
  ok: boolean;
  error?: string;
  user?: PublicUser;
}

interface AuthContextValue {
  user: PublicUser | null;
  allUsers: PublicUser[];
  isAuthReady: boolean;
  register: (input: RegisterInput) => Promise<AuthResult>;
  login: (email: string, password: string) => Promise<AuthResult>;
  quickDemoLogin: (role: "admin" | "student") => Promise<AuthResult>;
  logout: () => void;
  updateProfile: (patch: ProfilePatch) => AuthResult;
  adminUpdateUserRole: (targetUserId: string, role: UserRole) => void;
  adminSetHonoredTitle: (targetUserId: string, title: string | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function toPublicUser(account: UserAccount): PublicUser {
  const { passwordHash: _ph, salt: _s, ...pub } = account;
  return pub;
}

function readAccounts(): UserAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as UserAccount[]) : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: UserAccount[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    window.dispatchEvent(new Event(AUTH_SYNC_EVENT));
  } catch {
    // Ignore storage write error
  }
}

function readSessionUserId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

function writeSessionUserId(userId: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (userId) {
      window.localStorage.setItem(SESSION_KEY, userId);
    } else {
      window.localStorage.removeItem(SESSION_KEY);
    }
    window.dispatchEvent(new Event(AUTH_SYNC_EVENT));
  } catch {
    // Ignore storage write error
  }
}

async function ensureSeedAccounts(): Promise<UserAccount[]> {
  if (typeof window === "undefined") return [];
  const existing = readAccounts();
  if (
    window.localStorage.getItem(SEED_DONE_KEY) === "1" &&
    existing.length > 0
  ) {
    return existing;
  }

  const demoSpecs: {
    id: string;
    name: string;
    email: string;
    password: string;
    role: UserRole;
    audienceGroup: AudienceGroup;
    level: EnglishLevel;
    dailyGoal: number;
    headline: string;
    bio: string;
    interests: string[];
    avatarColor: AvatarColor;
    coverTheme: CoverTheme;
    honoredTitle?: string;
    daysAgo: number;
  }[] = [
    {
      id: "usr_admin_01",
      name: "Quản trị viên LingoFlip",
      email: "admin@lingoflip.vn",
      password: "admin123",
      role: "admin",
      audienceGroup: "working",
      level: "advanced",
      dailyGoal: 20,
      headline: "Điều phối chương trình học chuẩn CEFR",
      bio: "Quản lý học liệu 5 nhóm đối tượng, kiểm duyệt cộng đồng và tuyên dương học viên xuất sắc.",
      interests: ["CEFR", "Biên soạn", "SRS"],
      avatarColor: "violet",
      coverTheme: "midnight",
      honoredTitle: "Điều phối học thuật",
      daysAgo: 60,
    },
    {
      id: "usr_peer_minhanh",
      name: "Nguyễn Minh Anh",
      email: "minhanh@lingoflip.vn",
      password: "student123",
      role: "student",
      audienceGroup: "working",
      level: "intermediate",
      dailyGoal: 15,
      headline: "Mục tiêu giao tiếp công sở B2 trong 2 tháng",
      bio: "Product Manager luyện họp nhóm và viết email khách hàng mỗi sáng 15 phút.",
      interests: ["Công sở", "Họp nhóm", "Email"],
      avatarColor: "indigo",
      coverTheme: "aurora",
      honoredTitle: "Học viên xuất sắc tuần này",
      daysAgo: 28,
    },
    {
      id: "usr_peer_giabao",
      name: "Trần Gia Bảo",
      email: "giabao@lingoflip.vn",
      password: "student123",
      role: "student",
      audienceGroup: "university",
      level: "intermediate",
      dailyGoal: 20,
      headline: "Sinh viên năm 3 • Luyện thuyết trình & phỏng vấn STAR",
      bio: "Chuẩn bị phỏng vấn thực tập kỹ sư phần mềm tại công ty quốc tế.",
      interests: ["Thuyết trình", "Phỏng vấn", "IELTS"],
      avatarColor: "emerald",
      coverTheme: "forest",
      honoredTitle: "Chiến thần Streak 14 ngày",
      daysAgo: 21,
    },
    {
      id: "usr_peer_khanhlinh",
      name: "Lê Khánh Linh",
      email: "khanhlinh@lingoflip.vn",
      password: "student123",
      role: "student",
      audienceGroup: "high",
      level: "intermediate",
      dailyGoal: 15,
      headline: "Học sinh lớp 11 • Chinh phục B2 THPT",
      bio: "Yêu thích đọc hiểu tiếng Anh và tìm bạn cùng luyện viết câu phức mỗi tối.",
      interests: ["Đọc hiểu", "Ngữ pháp", "Ôn thi"],
      avatarColor: "sky",
      coverTheme: "ocean",
      honoredTitle: "Bứt phá CEFR A2 → B1",
      daysAgo: 15,
    },
    {
      id: "usr_peer_bemin",
      name: "Phạm Minh Khôi",
      email: "minhkhoi@lingoflip.vn",
      password: "student123",
      role: "student",
      audienceGroup: "primary",
      level: "beginner",
      dailyGoal: 10,
      headline: "Học sinh lớp 4 • Vui học tiếng Anh mỗi ngày",
      bio: "Con thích học từ mới về trường học, động vật và làm bài kiểm tra nhanh buổi sáng!",
      interests: ["Tiểu học", "Phát âm", "Trò chơi từ vựng"],
      avatarColor: "amber",
      coverTheme: "sunset",
      honoredTitle: "Ngôi sao Tiểu học chăm chỉ",
      daysAgo: 10,
    },
  ];

  const merged = [...existing];
  for (const spec of demoSpecs) {
    if (merged.some((acc) => acc.email === spec.email || acc.id === spec.id)) {
      continue;
    }
    const salt = generateSalt();
    const passwordHash = await hashPassword(spec.password, salt);
    const created = new Date();
    created.setDate(created.getDate() - spec.daysAgo);

    merged.push({
      id: spec.id,
      name: spec.name,
      email: spec.email,
      passwordHash,
      salt,
      role: spec.role,
      audienceGroup: spec.audienceGroup,
      level: spec.level,
      dailyGoal: spec.dailyGoal,
      headline: spec.headline,
      bio: spec.bio,
      interests: spec.interests,
      avatarColor: spec.avatarColor,
      coverTheme: spec.coverTheme,
      honoredTitle: spec.honoredTitle ?? null,
      createdAt: created.toISOString(),
    });
  }

  writeAccounts(merged);
  window.localStorage.setItem(SEED_DONE_KEY, "1");
  return merged;
}

function migrateGuestProgressToUser(userId: string): void {
  if (typeof window === "undefined") return;
  try {
    const targetStudyKey = `lingoflip_study_v2:${userId}`;
    if (!window.localStorage.getItem(targetStudyKey)) {
      const guestStudyRaw = window.localStorage.getItem(
        "lingoflip_study_v2:guest"
      );
      if (guestStudyRaw) {
        window.localStorage.setItem(targetStudyKey, guestStudyRaw);
      }
    }
  } catch {
    // Ignore migration errors
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [allUsers, setAllUsers] = useState<PublicUser[]>([]);
  const [isAuthReady, setIsAuthReady] = useState(false);

  const syncFromStorage = useCallback(() => {
    const accounts = readAccounts();
    setAllUsers(accounts.map(toPublicUser));
    const sessionId = readSessionUserId();
    if (!sessionId) {
      setUser(null);
      return;
    }
    const found = accounts.find((acc) => acc.id === sessionId);
    setUser(found ? toPublicUser(found) : null);
  }, []);

  useEffect(() => {
    let active = true;
    ensureSeedAccounts().then(() => {
      if (!active) return;
      syncFromStorage();
      setIsAuthReady(true);
    });

    const handleSync = () => syncFromStorage();
    window.addEventListener("storage", handleSync);
    window.addEventListener(AUTH_SYNC_EVENT, handleSync);
    return () => {
      active = false;
      window.removeEventListener("storage", handleSync);
      window.removeEventListener(AUTH_SYNC_EVENT, handleSync);
    };
  }, [syncFromStorage]);

  const register = useCallback(
    async (input: RegisterInput): Promise<AuthResult> => {
      const name = input.name.trim();
      const email = input.email.trim().toLowerCase();
      const password = input.password;

      if (name.length < 2) {
        return { ok: false, error: "Vui lòng nhập họ tên tối thiểu 2 ký tự." };
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { ok: false, error: "Địa chỉ email không hợp lệ." };
      }
      if (password.length < 6) {
        return { ok: false, error: "Mật khẩu cần có ít nhất 6 ký tự." };
      }

      const accounts = readAccounts();
      if (accounts.some((acc) => acc.email === email)) {
        return {
          ok: false,
          error:
            "Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác.",
        };
      }

      const salt = generateSalt();
      const passwordHash = await hashPassword(password, salt);

      const newAccount: UserAccount = {
        id: generateRandomId("usr"),
        name,
        email,
        passwordHash,
        salt,
        role: "student",
        audienceGroup: input.audienceGroup,
        level: input.level,
        dailyGoal: Math.min(60, Math.max(5, input.dailyGoal || 15)),
        headline: "Đang chinh phục tiếng Anh theo chuẩn CEFR",
        bio: "Học tiếng Anh đều đặn mỗi ngày cùng LingoFlip.",
        interests: ["Giao tiếp", "Từ vựng"],
        avatarColor: input.avatarColor ?? "indigo",
        coverTheme: "aurora",
        honoredTitle: null,
        createdAt: new Date().toISOString(),
      };

      const nextAccounts = [...accounts, newAccount];
      writeAccounts(nextAccounts);

      if (input.migrateGuestProgress !== false) {
        migrateGuestProgressToUser(newAccount.id);
      }

      const pub = toPublicUser(newAccount);
      setUser(pub);
      setAllUsers(nextAccounts.map(toPublicUser));
      writeSessionUserId(newAccount.id);

      return { ok: true, user: pub };
    },
    []
  );

  const login = useCallback(
    async (emailRaw: string, password: string): Promise<AuthResult> => {
      const email = emailRaw.trim().toLowerCase();
      if (!email || !password) {
        return { ok: false, error: "Vui lòng nhập đầy đủ email và mật khẩu." };
      }

      const accounts = await ensureSeedAccounts();
      const account = accounts.find((acc) => acc.email === email);
      if (!account) {
        return {
          ok: false,
          error:
            "Không tìm thấy tài khoản với email này. Bạn có thể đăng ký mới hoặc dùng tài khoản mẫu.",
        };
      }

      const candidateHash = await hashPassword(password, account.salt);
      if (candidateHash !== account.passwordHash) {
        return { ok: false, error: "Mật khẩu chưa chính xác. Vui lòng thử lại." };
      }

      const pub = toPublicUser(account);
      setUser(pub);
      writeSessionUserId(account.id);
      return { ok: true, user: pub };
    },
    []
  );

  const quickDemoLogin = useCallback(
    async (role: "admin" | "student"): Promise<AuthResult> => {
      if (role === "admin") {
        return login("admin@lingoflip.vn", "admin123");
      }
      return login("minhanh@lingoflip.vn", "student123");
    },
    [login]
  );

  const logout = useCallback(() => {
    setUser(null);
    writeSessionUserId(null);
  }, []);

  const updateProfile = useCallback((patch: ProfilePatch): AuthResult => {
    const sessionId = readSessionUserId();
    if (!sessionId) {
      return { ok: false, error: "Bạn cần đăng nhập để cập nhật hồ sơ." };
    }

    const accounts = readAccounts();
    const idx = accounts.findIndex((acc) => acc.id === sessionId);
    if (idx === -1) {
      return { ok: false, error: "Không tìm thấy tài khoản hiện tại." };
    }

    const current = accounts[idx];
    const nextName = patch.name !== undefined ? patch.name.trim() : current.name;
    if (nextName.length < 2) {
      return { ok: false, error: "Họ tên cần có tối thiểu 2 ký tự." };
    }

    const updated: UserAccount = {
      ...current,
      name: nextName,
      audienceGroup: patch.audienceGroup ?? current.audienceGroup,
      level: patch.level ?? current.level,
      dailyGoal:
        patch.dailyGoal !== undefined
          ? Math.min(60, Math.max(5, patch.dailyGoal))
          : current.dailyGoal,
      headline:
        patch.headline !== undefined ? patch.headline.trim() : current.headline,
      bio: patch.bio !== undefined ? patch.bio.trim() : current.bio,
      interests: patch.interests ?? current.interests,
      avatarColor: patch.avatarColor ?? current.avatarColor,
      coverTheme: patch.coverTheme ?? current.coverTheme,
    };

    const nextAccounts = [...accounts];
    nextAccounts[idx] = updated;
    writeAccounts(nextAccounts);

    const pub = toPublicUser(updated);
    setUser(pub);
    setAllUsers(nextAccounts.map(toPublicUser));
    return { ok: true, user: pub };
  }, []);

  const adminUpdateUserRole = useCallback(
    (targetUserId: string, role: UserRole) => {
      const accounts = readAccounts();
      const next = accounts.map((acc) =>
        acc.id === targetUserId ? { ...acc, role } : acc
      );
      writeAccounts(next);
      setAllUsers(next.map(toPublicUser));
    },
    []
  );

  const adminSetHonoredTitle = useCallback(
    (targetUserId: string, title: string | null) => {
      const accounts = readAccounts();
      const next = accounts.map((acc) =>
        acc.id === targetUserId
          ? { ...acc, honoredTitle: title?.trim() || null }
          : acc
      );
      writeAccounts(next);
      setAllUsers(next.map(toPublicUser));
    },
    []
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      allUsers,
      isAuthReady,
      register,
      login,
      quickDemoLogin,
      logout,
      updateProfile,
      adminUpdateUserRole,
      adminSetHonoredTitle,
    }),
    [
      user,
      allUsers,
      isAuthReady,
      register,
      login,
      quickDemoLogin,
      logout,
      updateProfile,
      adminUpdateUserRole,
      adminSetHonoredTitle,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
