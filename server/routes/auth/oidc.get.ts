// resource_access is present in the access token but not in UserInfo.
// The access token was issued and validated by Keycloak's token endpoint,
// so its claims are trustworthy within this callback.
function getClientRoles(accessToken: string, clientId: string): string[] {
  if (!clientId) return [];
  try {
    const [, payloadB64] = accessToken.split(".");
    if (!payloadB64) return [];
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf-8"),
    );
    const roles = payload?.resource_access?.[clientId]?.roles;
    if (Array.isArray(roles)) return roles.filter((r) => typeof r === "string");
    if (typeof roles === "string") return [roles];
    return [];
  } catch {
    return [];
  }
}

// The optional admin scope is only requested when BOTH env vars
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
      tokens: { access_token, refresh_token, expires_in },
    } = data;

    const config = useRuntimeConfig(event);
    const adminRole = config.public.skillMapAdminRole?.trim();
    const adminScope = config.skillMapAdminScope?.trim();

    let isAdmin = false;
    if (adminRole && adminScope && access_token) {
      const clientId = ((config as any).oauth?.oidc?.clientId as string) || "";
      isAdmin = getClientRoles(access_token, clientId).includes(adminRole);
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

    console.log("sessionUser", sessionUser);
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
