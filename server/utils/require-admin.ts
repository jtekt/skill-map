import type { H3Event } from "h3";

export function requireAdmin(event: H3Event): void {
  const config = useRuntimeConfig(event);
  const adminRole = config.public.skillMapAdminRole?.trim();
  const adminScope = config.skillMapAdminScope?.trim();

  // Admin authorization is disabled — allow everyone through.
  if (!adminRole || !adminScope) return;

  const auth = event.context.auth as any;

  if (!auth) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  if (auth.type === "session") {
    if (auth.session?.user?.isAdmin === true) return;
    throw createError({ statusCode: 403, statusMessage: "Forbidden" });
  }

  if (auth.type === "bearer") {
    // The Bearer JWT payload is the verified decoded token.
    const clientId = ((config as any).oauth?.oidc?.clientId as string) || "";
    const roles = auth.user?.resource_access?.[clientId]?.roles;
    const rolesArray: string[] = Array.isArray(roles)
      ? roles
      : typeof roles === "string"
        ? [roles]
        : [];
    if (rolesArray.includes(adminRole)) return;
    throw createError({ statusCode: 403, statusMessage: "Forbidden" });
  }

  throw createError({ statusCode: 403, statusMessage: "Forbidden" });
}
