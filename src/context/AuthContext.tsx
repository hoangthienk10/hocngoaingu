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
  AvatarColor,
  EnglishLevel,
  PublicUser,
  UserAccount,
} from "@/types/user";

const ACCOUNTS_KEY = "lingoflip_accounts_v1";
const SESSION_KEY = "lingoflip_session_v1";
const AUTH_SYNC_EVENT = "lingoflip-auth-updated";
const GUEST_PROGRESS_KEY = "lingoflip_progress_v1:guest";
const LEGACY_PROGRESS_KEY = "lingoflip_progress_v1";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  level: EnglishLevel;
  dailyGoal: number;
  avatarColor?: AvatarColor;
  migrateGuestProgress?: boolean;
}

export interface ProfilePatch {
  name?: string;
  level?: EnglishLevel;
  dailyGoal?: number;
  bio?: string;
  avatarColor?: AvatarColor;
}

interface AuthResult {
  ok: boolean;
  error?: string;
  user?: PublicUser;
}

interface AuthContextValue {
  user: PublicUser | null;
  isAuthReady: boolean;
  register: (input: RegisterInput) => Promise<AuthResult>;
  login: (email: string, password: string) => Promise<AuthResult>;
  logout: () => void;
  updateProfile: (patch: ProfilePatch) => AuthResult;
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

function migrateGuestProgressToUser(userId: string): void {
  if (typeof window === "undefined") return;
  try {
    const targetKey = `lingoflip_progress_v1:${userId}`;
    if (!window.localStorage.getItem(targetKey)) {
      const guestRaw =
        window.localStorage.getItem(GUEST_PROGRESS_KEY) ??
        window.localStorage.getItem(LEGACY_PROGRESS_KEY);
      if (guestRaw) {
        window.localStorage.setItem(targetKey, guestRaw);
      }
    }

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
  const [isAuthReady, setIsAuthReady] = useState(false);

  const syncFromStorage = useCallback(() => {
    const sessionId = readSessionUserId();
    if (!sessionId) {
      setUser(null);
      return;
    }
    const accounts = readAccounts();
    const found = accounts.find((acc) => acc.id === sessionId);
    setUser(found ? toPublicUser(found) : null);
  }, []);

  useEffect(() => {
    syncFromStorage();
    setIsAuthReady(true);

    const handleSync = () => syncFromStorage();
    window.addEventListener("storage", handleSync);
    window.addEventListener(AUTH_SYNC_EVENT, handleSync);
    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener(AUTH_SYNC_EVENT, handleSync);
    };
  }, [syncFromStorage]);

  const register = useCallback(async (input: RegisterInput): Promise<AuthResult> => {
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
        error: "Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác.",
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
      level: input.level,
      dailyGoal: Math.min(30, Math.max(1, input.dailyGoal || 5)),
      bio: "Học tiếng Anh đều đặn mỗi ngày cùng LingoFlip.",
      avatarColor: input.avatarColor ?? "indigo",
      createdAt: new Date().toISOString(),
    };

    writeAccounts([...accounts, newAccount]);

    if (input.migrateGuestProgress !== false) {
      migrateGuestProgressToUser(newAccount.id);
    }

    const pub = toPublicUser(newAccount);
    setUser(pub);
    writeSessionUserId(newAccount.id);

    return { ok: true, user: pub };
  }, []);

  const login = useCallback(async (emailRaw: string, password: string): Promise<AuthResult> => {
    const email = emailRaw.trim().toLowerCase();
    if (!email || !password) {
      return { ok: false, error: "Vui lòng nhập đầy đủ email và mật khẩu." };
    }

    const accounts = readAccounts();
    const account = accounts.find((acc) => acc.email === email);
    if (!account) {
      return {
        ok: false,
        error: "Không tìm thấy tài khoản với email này. Bạn có muốn tạo tài khoản mới?",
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
  }, []);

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
      level: patch.level ?? current.level,
      dailyGoal:
        patch.dailyGoal !== undefined
          ? Math.min(30, Math.max(1, patch.dailyGoal))
          : current.dailyGoal,
      bio: patch.bio !== undefined ? patch.bio.trim() : current.bio,
      avatarColor: patch.avatarColor ?? current.avatarColor,
    };

    const nextAccounts = [...accounts];
    nextAccounts[idx] = updated;
    writeAccounts(nextAccounts);

    const pub = toPublicUser(updated);
    setUser(pub);
    window.dispatchEvent(new Event(AUTH_SYNC_EVENT));
    return { ok: true, user: pub };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthReady,
      register,
      login,
      logout,
      updateProfile,
    }),
    [user, isAuthReady, register, login, logout, updateProfile]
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
