// Evaluated at server startup — determines the OIDC scope list for the lifetime
// of the process. The optional admin scope is only requested when BOTH env vars
// are non-empty, which is the same condition that activates admin enforcement.
const _startupAdminRole = process.env.NUXT_PUBLIC_SKILL_MAP_ADMIN_ROLE?.trim();
const _startupAdminScope = process.env.NUXT_SKILL_MAP_ADMIN_SCOPE?.trim();
const oidcScope =
  _startupAdminRole && _startupAdminScope ? [_startupAdminScope] : [];

export default defineOAuthOidcEventHandler({
  config: {
    scope: oidcScope,
  },

  async onSuccess(event, data) {
    const {
      user,
      tokens: { refresh_token, expires_in },
    } = data;
    console.log("logged in user", user, oidcScope);

    const config = useRuntimeConfig(event);
    const adminRole = config.public.skillMapAdminRole?.trim();
    const adminScope = config.skillMapAdminScope?.trim();

    let isAdmin = false;
    if (adminRole && adminScope) {
      const clientId = ((config as any).oauth?.oidc?.clientId as string) || "";
      const roles = (user as any).resource_access?.[clientId]?.roles;
      const rolesArray: string[] = Array.isArray(roles)
        ? roles
        : typeof roles === "string"
          ? [roles]
          : [];
      isAdmin = rolesArray.includes(adminRole);
    }

    const sessionUser = {
      sub: user.sub,
      email_verified: user.email_verified,
      name: user.name || user["display_name"],
      preferred_username: user.preferred_username,
      given_name: user.given_name,
      family_name: user.family_name,
      email: user.email,
      isAdmin,
    };

    await setUserSession(event, {
      user: sessionUser,
      tokens: {
        refresh_token,
        expires_at: Date.now() + (expires_in ?? 5 * 60) * 1000,
      },
    });
    return sendRedirect(event, "/");
  },

  onError(event, error) {
    console.error("OAuth error:", error);
    return sendRedirect(event, "/");
  },
});
