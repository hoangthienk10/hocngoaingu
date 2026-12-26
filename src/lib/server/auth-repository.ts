import {
  createSupabaseAdminClient,
  createSupabaseAnonClient,
  isSupabaseConfigured,
} from "@/lib/server/supabase";
import {
  changeUserPasswordServer,
  createUserServer,
  findUserByIdServer,
  findUserByIdentifierServer,
  listAllUsersServer,
  toPublicProfile,
  updateUserProfileServer,
  updateUserRoleServer,
  verifyPasswordServer,
} from "@/lib/server/user-store";
import type {
  AdminUsersApiResponse,
  EstimatedCefrLevel,
  PublicUserProfile,
  UserRole,
} from "@/types/admin";
import type { ContactType, KidStage, MascotId } from "@/types/kids";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

interface SupabaseProfileRow {
  id: string;
  username: string | null;
  email: string;
  phone: string | null;
  contact_type: ContactType | null;
  verified: boolean | null;
  verified_at: string | null;
  name: string;
  role: UserRole;
  estimated_level: EstimatedCefrLevel;
  completed_lessons_count: number | null;
  stage: KidStage | null;
  mascot: MascotId | null;
  created_at: string;
  last_active_at: string | null;
}

function mapSupabaseProfile(row: SupabaseProfileRow): PublicUserProfile {
  return {
    id: row.id,
    username: row.username ?? null,
    email: row.email,
    phone: row.phone ?? null,
    contactType: row.contact_type === "phone" ? "phone" : "email",
    verified: row.verified ?? true,
    verifiedAt: row.verified_at ?? row.created_at,
    name: row.name,
    role: row.role === "admin" ? "admin" : "user",
    estimatedLevel: row.estimated_level ?? null,
    createdAt: row.created_at,
    lastActiveAt: row.last_active_at ?? row.created_at,
    completedLessonsCount: row.completed_lessons_count ?? 0,
    stage:
      row.stage === "preschool" ||
      row.stage === "primary_1_2" ||
      row.stage === "primary_3_5"
        ? row.stage
        : "primary_1_2",
    mascot: row.mascot ?? "bunny",
  };
}

function normalizePhoneIdentifier(raw: string): string {
  const digits = raw.trim().replace(/[\s.-]/g, "");
  if (digits.startsWith("+84")) return "0" + digits.slice(3);
  if (digits.startsWith("84") && digits.length >= 11) return "0" + digits.slice(2);
  return digits;
}

export async function findUserByIdRepo(
  userId: string
): Promise<PublicUserProfile | null> {
  if (!isSupabaseConfigured()) {
    const local = findUserByIdServer(userId);
    return local ? toPublicProfile(local) : null;
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) return null;
  return mapSupabaseProfile(data as SupabaseProfileRow);
}

export async function authenticateUserRepo(
  identifierRaw: string,
  password: string
): Promise<
  | {
      ok: true;
      user: PublicUserProfile;
      provider: "supabase" | "local";
      sbAccessToken?: string;
    }
  | { ok: false; status: number; error: string }
> {
  const identifier = identifierRaw.trim();
  const cleaned = identifier.toLowerCase();

  if (!isSupabaseConfigured()) {
    const user = findUserByIdentifierServer(identifier);
    if (!user) {
      return {
        ok: false,
        status: 401,
        error: "Không tìm thấy tài khoản với thông tin đăng nhập này.",
      };
    }
    if (!verifyPasswordServer(password, user.salt, user.passwordHash)) {
      return {
        ok: false,
        status: 401,
        error: "Mật khẩu chưa chính xác. Vui lòng thử lại.",
      };
    }
    const touched =
      updateUserProfileServer(user.id, { touchActive: true }) ?? user;
    return { ok: true, user: toPublicProfile(touched), provider: "local" };
  }

  // Supabase Auth mode: resolve username (e.g. "admin") or phone -> email
  const admin = createSupabaseAdminClient();
  const configuredAdminUsername = (
    process.env.ADMIN_USERNAME || "admin"
  ).toLowerCase();
  const configuredAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  let targetEmail: string | null = null;

  if (cleaned.includes("@")) {
    targetEmail = cleaned;
  } else {
    const normalizedPhone = normalizePhoneIdentifier(cleaned);
    const { data: byUsername } = await admin
      .from("profiles")
      .select("email")
      .ilike("username", cleaned)
      .maybeSingle();

    if (byUsername?.email) {
      targetEmail = String(byUsername.email).toLowerCase();
    } else if (cleaned === configuredAdminUsername && configuredAdminEmail) {
      targetEmail = configuredAdminEmail;
    } else {
      const { data: byPhone } = await admin
        .from("profiles")
        .select("email")
        .eq("phone", normalizedPhone)
        .maybeSingle();
      if (byPhone?.email) {
        targetEmail = String(byPhone.email).toLowerCase();
      }
    }
  }

  if (!targetEmail) {
    return {
      ok: false,
      status: 401,
      error: "Không tìm thấy tài khoản với thông tin đăng nhập này.",
    };
  }

  const anon = createSupabaseAnonClient();
  const { data: authData, error: authErr } =
    await anon.auth.signInWithPassword({
      email: targetEmail,
      password,
    });

  if (authErr || !authData.user || !authData.session) {
    return {
      ok: false,
      status: 401,
      error: "Mật khẩu chưa chính xác. Vui lòng thử lại.",
    };
  }

  const nowIso = new Date().toISOString();
  const { data: profileRow } = await admin
    .from("profiles")
    .update({ last_active_at: nowIso })
    .eq("id", authData.user.id)
    .select("*")
    .maybeSingle();

  if (profileRow) {
    return {
      ok: true,
      user: mapSupabaseProfile(profileRow as SupabaseProfileRow),
      provider: "supabase",
      sbAccessToken: authData.session.access_token,
    };
  }

  // Auto-heal missing profile row (never escalates to admin)
  const { data: inserted } = await admin
    .from("profiles")
    .upsert(
      {
        id: authData.user.id,
        email: targetEmail,
        name:
          (authData.user.user_metadata?.name as string | undefined) ||
          targetEmail.split("@")[0],
        role: "user",
        verified: true,
        verified_at: nowIso,
        last_active_at: nowIso,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  return {
    ok: true,
    user: mapSupabaseProfile(inserted as SupabaseProfileRow),
    provider: "supabase",
    sbAccessToken: authData.session.access_token,
  };
}

export async function registerUserRepo(input: {
  name: string;
  contact: string;
  contactType: ContactType;
  password: string;
  stage: KidStage;
  mascot: MascotId;
  verifiedAt?: string | null;
}): Promise<
  | {
      ok: true;
      user: PublicUserProfile;
      provider: "supabase" | "local";
      sbAccessToken?: string;
    }
  | { ok: false; status: number; error: string }
> {
  if (!isSupabaseConfigured()) {
    const created = createUserServer(input);
    if (!created.ok) {
      return { ok: false, status: 409, error: created.error };
    }
    return { ok: true, user: toPublicProfile(created.user), provider: "local" };
  }

  const admin = createSupabaseAdminClient();
  const nowIso = new Date().toISOString();
  const normalizedPhone =
    input.contactType === "phone"
      ? normalizePhoneIdentifier(input.contact)
      : null;
  const email =
    input.contactType === "email"
      ? input.contact.trim().toLowerCase()
      : `${(normalizedPhone ?? input.contact).replace(/\D/g, "")}@phone.tienganhchobe.vn`;

  // Check duplicate email or phone
  const { data: existing } = await admin
    .from("profiles")
    .select("id")
    .or(
      normalizedPhone
        ? `email.eq.${email},phone.eq.${normalizedPhone}`
        : `email.eq.${email}`
    )
    .limit(1);

  if (existing && existing.length > 0) {
    return {
      ok: false,
      status: 409,
      error:
        input.contactType === "phone"
          ? "Số điện thoại này đã được đăng ký."
          : "Email này đã được đăng ký.",
    };
  }

  const { data: createdAuth, error: createErr } =
    await admin.auth.admin.createUser({
      email,
      password: input.password,
      email_confirm: true,
      user_metadata: {
        name: input.name.trim(),
        stage: input.stage,
        mascot: input.mascot,
      },
    });

  if (createErr || !createdAuth.user) {
    return {
      ok: false,
      status: 409,
      error: createErr?.message || "Không thể tạo tài khoản Supabase Auth.",
    };
  }

  const initialLevel: EstimatedCefrLevel =
    input.stage === "preschool"
      ? "Pre-A1"
      : input.stage === "primary_1_2"
      ? "A1"
      : "A2";

  // SECURITY: Always enforce role = "user" on self-registration
  const { data: profileRow, error: profileErr } = await admin
    .from("profiles")
    .upsert(
      {
        id: createdAuth.user.id,
        username: null,
        email,
        phone: normalizedPhone,
        contact_type: input.contactType,
        verified: true,
        verified_at: input.verifiedAt ?? nowIso,
        name: input.name.trim(),
        role: "user",
        estimated_level: initialLevel,
        completed_lessons_count: 0,
        stage: input.stage,
        mascot: input.mascot,
        created_at: nowIso,
        last_active_at: nowIso,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (profileErr || !profileRow) {
    return {
      ok: false,
      status: 500,
      error: profileErr?.message || "Không thể tạo hồ sơ người dùng.",
    };
  }

  // Sign in to obtain a real Supabase JWT for RLS-scoped queries
  const anon = createSupabaseAnonClient();
  const { data: sessionData } = await anon.auth.signInWithPassword({
    email,
    password: input.password,
  });

  return {
    ok: true,
    user: mapSupabaseProfile(profileRow as SupabaseProfileRow),
    provider: "supabase",
    sbAccessToken: sessionData.session?.access_token,
  };
}

export async function changePasswordRepo(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (newPassword.length < 8) {
    return {
      ok: false,
      status: 400,
      error: "Mật khẩu mới cần có tối thiểu 8 ký tự.",
    };
  }

  if (!isSupabaseConfigured()) {
    return changeUserPasswordServer(userId, currentPassword, newPassword);
  }

  const profile = await findUserByIdRepo(userId);
  if (!profile) {
    return { ok: false, status: 404, error: "Không tìm thấy tài khoản." };
  }

  // Verify current password against Supabase Auth before updating
  const anon = createSupabaseAnonClient();
  const { error: verifyErr } = await anon.auth.signInWithPassword({
    email: profile.email,
    password: currentPassword,
  });
  if (verifyErr) {
    return {
      ok: false,
      status: 401,
      error: "Mật khẩu hiện tại chưa chính xác.",
    };
  }

  const admin = createSupabaseAdminClient();
  const { error: updateErr } = await admin.auth.admin.updateUserById(userId, {
    password: newPassword,
  });
  if (updateErr) {
    return {
      ok: false,
      status: 500,
      error: updateErr.message || "Không thể cập nhật mật khẩu trên Supabase.",
    };
  }

  return { ok: true };
}

export async function listAdminUsersRepo(params: {
  q: string;
  roleFilter: string;
  levelFilter: string;
  page: number;
  pageSize: number;
}): Promise<AdminUsersApiResponse> {
  let allUsers: PublicUserProfile[];

  if (!isSupabaseConfigured()) {
    allUsers = listAllUsersServer().map(toPublicProfile);
  } else {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(error.message);
    }
    allUsers = ((data ?? []) as SupabaseProfileRow[]).map(mapSupabaseProfile);
  }

  const now = Date.now();
  const stats = {
    totalRegistered: allUsers.length,
    newLast7Days: allUsers.filter(
      (u) => now - new Date(u.createdAt).getTime() <= SEVEN_DAYS_MS
    ).length,
    activeUsers: allUsers.filter(
      (u) => now - new Date(u.lastActiveAt).getTime() <= SEVEN_DAYS_MS
    ).length,
    withPlacementCount: allUsers.filter((u) => u.estimatedLevel !== null).length,
    completedAtLeastOneCount: allUsers.filter(
      (u) => u.completedLessonsCount >= 1
    ).length,
  };

  const q = params.q.trim().toLowerCase();
  const filtered = allUsers
    .filter((u) => {
      if (params.roleFilter !== "all" && u.role !== params.roleFilter) {
        return false;
      }
      if (params.levelFilter !== "all") {
        if (params.levelFilter === "none") {
          if (u.estimatedLevel !== null) return false;
        } else if (u.estimatedLevel !== params.levelFilter) {
          return false;
        }
      }
      if (q) {
        const hay =
          `${u.name} ${u.username ?? ""} ${u.email} ${u.phone ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / params.pageSize));
  const safePage = Math.min(params.page, totalPages);
  const start = (safePage - 1) * params.pageSize;

  return {
    ok: true,
    users: filtered.slice(start, start + params.pageSize),
    pagination: {
      page: safePage,
      pageSize: params.pageSize,
      totalItems,
      totalPages,
    },
    stats,
  };
}

export async function updateUserRoleRepo(
  targetUserId: string,
  nextRole: UserRole,
  actingAdminId: string
): Promise<
  | { ok: true; user: PublicUserProfile }
  | { ok: false; status: number; error: string }
> {
  if (!isSupabaseConfigured()) {
    const res = updateUserRoleServer(targetUserId, nextRole, actingAdminId);
    if (!res.ok) return res;
    return { ok: true, user: toPublicProfile(res.user) };
  }

  const admin = createSupabaseAdminClient();
  const { data: target, error: findErr } = await admin
    .from("profiles")
    .select("*")
    .eq("id", targetUserId)
    .maybeSingle();

  if (findErr || !target) {
    return { ok: false, status: 404, error: "Không tìm thấy người dùng." };
  }

  const targetRow = target as SupabaseProfileRow;
  if (targetRow.role === "admin" && nextRole === "user") {
    const { count } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin");

    if ((count ?? 0) <= 1) {
      return {
        ok: false,
        status: 400,
        error:
          targetUserId === actingAdminId
            ? "Không thể tự hạ quyền tài khoản admin cuối cùng của hệ thống."
            : "Không thể hạ quyền tài khoản admin cuối cùng của hệ thống.",
      };
    }
  }

  const { data: updated, error: updErr } = await admin
    .from("profiles")
    .update({ role: nextRole })
    .eq("id", targetUserId)
    .select("*")
    .single();

  if (updErr || !updated) {
    return {
      ok: false,
      status: 500,
      error: updErr?.message || "Không thể cập nhật vai trò người dùng.",
    };
  }

  return {
    ok: true,
    user: mapSupabaseProfile(updated as SupabaseProfileRow),
  };
}

export async function updateUserProfileRepo(
  userId: string,
  patch: {
    name?: string;
    stage?: KidStage;
    mascot?: MascotId;
    estimatedLevel?: EstimatedCefrLevel;
    completedLessonsCount?: number;
    touchActive?: boolean;
  }
): Promise<PublicUserProfile | null> {
  if (!isSupabaseConfigured()) {
    const updated = updateUserProfileServer(userId, patch);
    return updated ? toPublicProfile(updated) : null;
  }

  const admin = createSupabaseAdminClient();
  const current = await findUserByIdRepo(userId);
  if (!current) return null;

  const updateBody: Record<string, unknown> = {};
  if (patch.name !== undefined) updateBody.name = patch.name.trim();
  if (patch.stage !== undefined) updateBody.stage = patch.stage;
  if (patch.mascot !== undefined) updateBody.mascot = patch.mascot;
  if (patch.estimatedLevel !== undefined) {
    updateBody.estimated_level = patch.estimatedLevel;
  }
  if (patch.completedLessonsCount !== undefined) {
    updateBody.completed_lessons_count = Math.max(
      current.completedLessonsCount,
      patch.completedLessonsCount
    );
  }
  if (patch.touchActive !== false) {
    updateBody.last_active_at = new Date().toISOString();
  }

  const { data, error } = await admin
    .from("profiles")
    .update(updateBody)
    .eq("id", userId)
    .select("*")
    .single();

  if (error || !data) return null;
  return mapSupabaseProfile(data as SupabaseProfileRow);
}
