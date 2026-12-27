import {
  createSupabaseAdminClient,
  createSupabaseAnonClient,
  createSupabaseUserClient,
  hasSupabaseServiceRole,
  isSupabaseConfigured,
} from "@/lib/server/supabase";
import {
  adminDeleteUserServer,
  adminUpdateUserServer,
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
  UserPlan,
  UserRole,
  UserStatus,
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
  plan?: UserPlan | null;
  status?: UserStatus | null;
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
    plan:
      row.plan === "pro" || row.plan === "vip" ? row.plan : "free",
    status: row.status === "suspended" ? "suspended" : "active",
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

function looksLikePhone(raw: string): boolean {
  const normalized = normalizePhoneIdentifier(raw);
  return /^0\d{8,10}$/.test(normalized);
}

function getSupabaseClientForRequest(sbAccessToken?: string) {
  if (sbAccessToken) {
    return createSupabaseUserClient(sbAccessToken);
  }
  if (hasSupabaseServiceRole()) {
    return createSupabaseAdminClient();
  }
  return null;
}

export async function findUserByIdRepo(
  userId: string,
  options?: { sbAccessToken?: string }
): Promise<PublicUserProfile | null> {
  if (!isSupabaseConfigured()) {
    const local = findUserByIdServer(userId);
    return local ? toPublicProfile(local) : null;
  }

  const client = getSupabaseClientForRequest(options?.sbAccessToken);
  if (!client) return null;

  const { data, error } = await client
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
      sbRefreshToken?: string;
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
    if ((user.status ?? "active") === "suspended") {
      return {
        ok: false,
        status: 403,
        error:
          "Tài khoản của bạn hiện đang bị tạm khóa. Vui lòng liên hệ quản trị viên.",
      };
    }
    const touched =
      updateUserProfileServer(user.id, { touchActive: true }) ?? user;
    return { ok: true, user: toPublicProfile(touched), provider: "local" };
  }

  // Supabase Auth mode: deterministically resolve email, ADMIN_USERNAME, or phone -> email
  const configuredAdminUsername = (
    process.env.ADMIN_USERNAME || "admin"
  ).toLowerCase();
  const configuredAdminEmail = (
    process.env.ADMIN_EMAIL || "admin@tienganhchobe.vn"
  )
    .trim()
    .toLowerCase();

  let targetEmail: string | null = null;

  if (cleaned.includes("@")) {
    targetEmail = cleaned;
  } else if (cleaned === configuredAdminUsername) {
    targetEmail = configuredAdminEmail;
  } else if (looksLikePhone(cleaned)) {
    const normalizedPhone = normalizePhoneIdentifier(cleaned);
    targetEmail = `phone.${normalizedPhone}@tienganhchobe.vn`;
  } else if (hasSupabaseServiceRole()) {
    const admin = createSupabaseAdminClient();
    const { data: byUsername } = await admin
      .from("profiles")
      .select("email")
      .ilike("username", cleaned)
      .maybeSingle();
    if (byUsername?.email) {
      targetEmail = String(byUsername.email).toLowerCase();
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
      error: "Thông tin đăng nhập hoặc mật khẩu chưa chính xác.",
    };
  }

  const accessToken = authData.session.access_token;
  const refreshToken = authData.session.refresh_token;
  const userClient = createSupabaseUserClient(accessToken);
  const nowIso = new Date().toISOString();

  // Execute under User JWT (enforces RLS on public.profiles)
  const { data: profileRow } = await userClient
    .from("profiles")
    .update({ last_active_at: nowIso })
    .eq("id", authData.user.id)
    .select("*")
    .maybeSingle();

  if (profileRow) {
    const mapped = mapSupabaseProfile(profileRow as SupabaseProfileRow);
    if (mapped.status === "suspended") {
      return {
        ok: false,
        status: 403,
        error:
          "Tài khoản của bạn hiện đang bị tạm khóa. Vui lòng liên hệ quản trị viên.",
      };
    }
    return {
      ok: true,
      user: mapped,
      provider: "supabase",
      sbAccessToken: accessToken,
      sbRefreshToken: refreshToken,
    };
  }

  // Auto-create own profile if missing (RLS policy profiles_insert_own enforces role = 'user')
  const { data: inserted, error: insertErr } = await userClient
    .from("profiles")
    .insert({
      id: authData.user.id,
      email: targetEmail,
      name:
        (authData.user.user_metadata?.name as string | undefined) ||
        targetEmail.split("@")[0],
      role: "user",
      verified: true,
      verified_at: nowIso,
      last_active_at: nowIso,
    })
    .select("*")
    .single();

  if (insertErr || !inserted) {
    return {
      ok: false,
      status: 500,
      error: "Không thể khởi tạo hồ sơ người dùng từ Supabase.",
    };
  }

  return {
    ok: true,
    user: mapSupabaseProfile(inserted as SupabaseProfileRow),
    provider: "supabase",
    sbAccessToken: accessToken,
    sbRefreshToken: refreshToken,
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
      sbRefreshToken?: string;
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

  const nowIso = new Date().toISOString();
  const normalizedPhone =
    input.contactType === "phone"
      ? normalizePhoneIdentifier(input.contact)
      : null;
  const email =
    input.contactType === "email"
      ? input.contact.trim().toLowerCase()
      : `phone.${(normalizedPhone ?? input.contact).replace(/\D/g, "")}@tienganhchobe.vn`;

  const initialLevel: EstimatedCefrLevel =
    input.stage === "preschool"
      ? "Pre-A1"
      : input.stage === "primary_1_2"
      ? "A1"
      : "A2";

  const anon = createSupabaseAnonClient();
  let userId: string;
  let accessToken: string | undefined;
  let refreshToken: string | undefined;

  if (hasSupabaseServiceRole()) {
    const admin = createSupabaseAdminClient();
    const { data: createdAuth, error: createErr } =
      await admin.auth.admin.createUser({
        email,
        password: input.password,
        email_confirm: true,
        user_metadata: {
          name: input.name.trim(),
          stage: input.stage,
          mascot: input.mascot,
          phone: normalizedPhone,
          contact_type: input.contactType,
        },
      });

    if (createErr || !createdAuth.user) {
      return {
        ok: false,
        status: 409,
        error:
          createErr?.message ||
          "Email hoặc Số điện thoại này đã được đăng ký.",
      };
    }

    userId = createdAuth.user.id;
    const { data: sessionData } = await anon.auth.signInWithPassword({
      email,
      password: input.password,
    });
    accessToken = sessionData.session?.access_token;
    refreshToken = sessionData.session?.refresh_token;
  } else {
    // RLS-first public signUp (DB trigger private.handle_new_auth_user creates profiles row with role='user')
    const { data: signUpData, error: signUpErr } = await anon.auth.signUp({
      email,
      password: input.password,
      options: {
        data: {
          name: input.name.trim(),
          stage: input.stage,
          mascot: input.mascot,
          phone: normalizedPhone,
          contact_type: input.contactType,
        },
      },
    });

    if (signUpErr || !signUpData.user) {
      return {
        ok: false,
        status: 409,
        error:
          signUpErr?.message || "Email hoặc Số điện thoại này đã được đăng ký.",
      };
    }

    userId = signUpData.user.id;
    accessToken = signUpData.session?.access_token;
    refreshToken = signUpData.session?.refresh_token;

    if (!accessToken) {
      // Attempt immediate sign-in (works when email autoconfirm is enabled)
      const { data: signInData } = await anon.auth.signInWithPassword({
        email,
        password: input.password,
      });
      accessToken = signInData.session?.access_token;
      refreshToken = signInData.session?.refresh_token;
    }

    if (!accessToken) {
      return {
        ok: false,
        status: 202,
        error:
          "Tài khoản đã được tạo! Vui lòng mở Email để xác nhận đường dẫn kích hoạt từ Supabase rồi đăng nhập.",
      };
    }
  }

  const client = getSupabaseClientForRequest(accessToken);
  if (!client) {
    return {
      ok: false,
      status: 500,
      error: "Không thể thiết lập phiên Supabase sau khi đăng ký.",
    };
  }

  const { data: profileRow } = await client
    .from("profiles")
    .update({
      name: input.name.trim(),
      phone: normalizedPhone,
      contact_type: input.contactType,
      stage: input.stage,
      mascot: input.mascot,
      estimated_level: initialLevel,
      verified: true,
      verified_at: input.verifiedAt ?? nowIso,
      last_active_at: nowIso,
    })
    .eq("id", userId)
    .select("*")
    .maybeSingle();

  if (profileRow) {
    const mapped = mapSupabaseProfile(profileRow as SupabaseProfileRow);
    if (mapped.status === "suspended") {
      return {
        ok: false,
        status: 403,
        error:
          "Tài khoản của bạn hiện đang bị tạm khóa. Vui lòng liên hệ quản trị viên.",
      };
    }
    return {
      ok: true,
      user: mapped,
      provider: "supabase",
      sbAccessToken: accessToken,
      sbRefreshToken: refreshToken,
    };
  }

  // Fallback read if trigger just inserted the row
  const loaded = await findUserByIdRepo(userId, { sbAccessToken: accessToken });
  if (!loaded) {
    return {
      ok: false,
      status: 500,
      error: "Không thể đọc hồ sơ vừa tạo trên Supabase.",
    };
  }

  return {
    ok: true,
    user: loaded,
    provider: "supabase",
    sbAccessToken: accessToken,
    sbRefreshToken: refreshToken,
  };
}

export async function changePasswordRepo(
  userId: string,
  currentPassword: string,
  newPassword: string,
  options?: { sbAccessToken?: string }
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

  const profile = await findUserByIdRepo(userId, {
    sbAccessToken: options?.sbAccessToken,
  });
  if (!profile) {
    return { ok: false, status: 404, error: "Không tìm thấy tài khoản." };
  }

  // Verify current password via Supabase Auth and obtain an active auth session
  const anon = createSupabaseAnonClient();
  const { data: signInData, error: verifyErr } =
    await anon.auth.signInWithPassword({
      email: profile.email,
      password: currentPassword,
    });
  if (verifyErr || !signInData.session) {
    return {
      ok: false,
      status: 401,
      error: "Mật khẩu hiện tại chưa chính xác.",
    };
  }

  const { error: updateErr } = await anon.auth.updateUser({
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

export async function listAdminUsersRepo(
  params: {
    q: string;
    roleFilter: string;
    planFilter?: string;
    statusFilter?: string;
    levelFilter: string;
    page: number;
    pageSize: number;
  },
  options?: { sbAccessToken?: string }
): Promise<AdminUsersApiResponse> {
  let allUsers: PublicUserProfile[];

  if (!isSupabaseConfigured()) {
    allUsers = listAllUsersServer().map(toPublicProfile);
  } else {
    // Uses Admin JWT (RLS policy profiles_select_own_or_admin enforces private.is_admin()!)
    const client = getSupabaseClientForRequest(options?.sbAccessToken);
    if (!client) {
      throw new Error("Thiếu phiên Supabase để truy vấn danh sách người dùng.");
    }
    const { data, error } = await client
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
    upgradedUsersCount: allUsers.filter(
      (u) => u.plan === "pro" || u.plan === "vip"
    ).length,
    suspendedUsersCount: allUsers.filter((u) => u.status === "suspended").length,
  };

  const q = params.q.trim().toLowerCase();
  const planFilter = (params.planFilter ?? "all").toLowerCase();
  const statusFilter = (params.statusFilter ?? "all").toLowerCase();

  const filtered = allUsers
    .filter((u) => {
      if (params.roleFilter !== "all" && u.role !== params.roleFilter) {
        return false;
      }
      if (planFilter !== "all" && u.plan !== planFilter) {
        return false;
      }
      if (statusFilter !== "all" && u.status !== statusFilter) {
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
  actingAdminId: string,
  options?: { sbAccessToken?: string }
): Promise<
  | { ok: true; user: PublicUserProfile }
  | { ok: false; status: number; error: string }
> {
  if (!isSupabaseConfigured()) {
    const res = updateUserRoleServer(targetUserId, nextRole, actingAdminId);
    if (!res.ok) return res;
    return { ok: true, user: toPublicProfile(res.user) };
  }

  const client = getSupabaseClientForRequest(options?.sbAccessToken);
  if (!client) {
    return {
      ok: false,
      status: 401,
      error: "Thiếu phiên quản trị Supabase hợp lệ.",
    };
  }

  const { data: target, error: findErr } = await client
    .from("profiles")
    .select("*")
    .eq("id", targetUserId)
    .maybeSingle();

  if (findErr || !target) {
    return { ok: false, status: 404, error: "Không tìm thấy người dùng." };
  }

  const targetRow = target as SupabaseProfileRow;
  if (targetRow.role === "admin" && nextRole === "user") {
    const { count } = await client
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

  const { data: updated, error: updErr } = await client
    .from("profiles")
    .update({ role: nextRole })
    .eq("id", targetUserId)
    .select("*")
    .single();

  if (updErr || !updated) {
    const msg = updErr?.message || "Không thể cập nhật vai trò người dùng.";
    return {
      ok: false,
      status: msg.toLowerCase().includes("last admin") ? 400 : 500,
      error: msg,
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
  },
  options?: { sbAccessToken?: string }
): Promise<PublicUserProfile | null> {
  if (!isSupabaseConfigured()) {
    const updated = updateUserProfileServer(userId, patch);
    return updated ? toPublicProfile(updated) : null;
  }

  const client = getSupabaseClientForRequest(options?.sbAccessToken);
  if (!client) return null;

  const current = await findUserByIdRepo(userId, {
    sbAccessToken: options?.sbAccessToken,
  });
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

  const { data, error } = await client
    .from("profiles")
    .update(updateBody)
    .eq("id", userId)
    .select("*")
    .single();

  if (error || !data) return null;
  return mapSupabaseProfile(data as SupabaseProfileRow);
}

export async function adminUpdateUserRepo(
  targetUserId: string,
  patch: {
    role?: UserRole;
    plan?: UserPlan;
    status?: UserStatus;
    name?: string;
    estimatedLevel?: EstimatedCefrLevel;
  },
  actingAdminId: string,
  options?: { sbAccessToken?: string }
): Promise<
  | { ok: true; user: PublicUserProfile }
  | { ok: false; status: number; error: string }
> {
  if (!isSupabaseConfigured()) {
    const res = adminUpdateUserServer(targetUserId, patch, actingAdminId);
    if (!res.ok) return res;
    return { ok: true, user: toPublicProfile(res.user) };
  }

  const client = getSupabaseClientForRequest(options?.sbAccessToken);
  if (!client) {
    return {
      ok: false,
      status: 401,
      error: "Thiếu phiên quản trị Supabase hợp lệ.",
    };
  }

  const { data: target, error: findErr } = await client
    .from("profiles")
    .select("*")
    .eq("id", targetUserId)
    .maybeSingle();

  if (findErr || !target) {
    return { ok: false, status: 404, error: "Không tìm thấy người dùng." };
  }

  const targetRow = target as SupabaseProfileRow;
  const nextRole = patch.role ?? targetRow.role;
  const nextStatus = patch.status ?? targetRow.status ?? "active";

  if (
    targetRow.role === "admin" &&
    (nextRole === "user" || nextStatus === "suspended")
  ) {
    const { count } = await client
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin")
      .eq("status", "active");

    if ((count ?? 0) <= 1) {
      return {
        ok: false,
        status: 400,
        error:
          "Không thể hạ quyền hoặc tạm khóa tài khoản admin hoạt động cuối cùng.",
      };
    }
  }

  const updateBody: Record<string, unknown> = {};
  if (patch.role !== undefined) updateBody.role = patch.role;
  if (patch.plan !== undefined) updateBody.plan = patch.plan;
  if (patch.status !== undefined) updateBody.status = patch.status;
  if (patch.name !== undefined) updateBody.name = patch.name.trim();
  if (patch.estimatedLevel !== undefined) {
    updateBody.estimated_level = patch.estimatedLevel;
  }

  const { data: updated, error: updErr } = await client
    .from("profiles")
    .update(updateBody)
    .eq("id", targetUserId)
    .select("*")
    .single();

  if (updErr || !updated) {
    const msg = updErr?.message || "Không thể cập nhật tài khoản người dùng.";
    return {
      ok: false,
      status: msg.toLowerCase().includes("last") ? 400 : 500,
      error: msg,
    };
  }

  return {
    ok: true,
    user: mapSupabaseProfile(updated as SupabaseProfileRow),
  };
}

export async function adminDeleteUserRepo(
  targetUserId: string,
  actingAdminId: string,
  options?: { sbAccessToken?: string }
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (targetUserId === actingAdminId) {
    return {
      ok: false,
      status: 400,
      error: "Không thể tự xóa tài khoản quản trị đang đăng nhập.",
    };
  }

  if (!isSupabaseConfigured()) {
    return adminDeleteUserServer(targetUserId, actingAdminId);
  }

  const client = getSupabaseClientForRequest(options?.sbAccessToken);
  if (!client) {
    return {
      ok: false,
      status: 401,
      error: "Thiếu phiên quản trị Supabase hợp lệ.",
    };
  }

  const { data, error } = await client.rpc("admin_delete_user", {
    target_user_id: targetUserId,
  });

  if (error) {
    const msg = error.message || "Không thể xóa tài khoản trên Supabase.";
    const isRuleErr =
      msg.toLowerCase().includes("cannot delete") ||
      msg.toLowerCase().includes("last admin");
    return {
      ok: false,
      status: isRuleErr ? 400 : 500,
      error: isRuleErr
        ? "Không thể tự xóa chính mình hoặc xóa tài khoản admin cuối cùng."
        : msg,
    };
  }

  if (data === false) {
    return { ok: false, status: 404, error: "Không tìm thấy tài khoản cần xóa." };
  }

  return { ok: true };
}
