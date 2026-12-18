export function resolveNaroTutorAccess(user, adminRows = []) {
  const userId = typeof user?.id === "string" ? user.id.trim() : "";
  if (!userId) {
    return {
      allowed: false,
      userId: "",
      isAdmin: false,
      status: 401,
      error: "Identitas akun tidak dapat diverifikasi."
    };
  }

  const isAdmin = Array.isArray(adminRows) && adminRows.some(
    (row) => row && row.user_id === userId
  );

  return { allowed: true, userId, isAdmin };
}
