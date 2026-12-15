const allowedAdminEmails = new Set([
  "rhythm.donorcaredpt@gmail.com",
  "jisan.ahmed.official.2002@gmail.com",
]);

export function isAllowedAdminEmail(email?: string | null): boolean {
  return allowedAdminEmails.has((email ?? "").trim().toLowerCase());
}
