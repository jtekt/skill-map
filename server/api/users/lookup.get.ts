export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event);

  const lookupUrl = config.public.userLookup.url?.trim();
  const identifierField = config.public.userLookup.identifierField?.trim();
  const displayNameField = config.public.userLookup.displayNameField?.trim();

  // User lookup not configured — return empty without touching tokens.
  if (!lookupUrl || !identifierField || !displayNameField) {
    return [];
  }

  const rawIds = getQuery(event).ids;
  const ids = (Array.isArray(rawIds) ? rawIds : rawIds ? [rawIds] : []) as string[];

  if (ids.length === 0) return [];

  // Retrieve the refresh token from the authenticated session.
  const session = await getUserSession(event);
  const refreshToken = session?.tokens?.refresh_token;

  if (!refreshToken) {
    return ids.map((id) => ({ user_id: id, display_name: id }));
  }

  // Resolve the Keycloak token endpoint from the OIDC discovery document.
  const oidcDiscovery = await getOidcConfig(event);
  if (!oidcDiscovery?.token_endpoint) {
    return ids.map((id) => ({ user_id: id, display_name: id }));
  }

  const clientId = ((config as any).oauth?.oidc?.clientId as string) || "";

  // Exchange the refresh token for a fresh access token.
  let accessToken: string;
  try {
    const tokenResponse = await $fetch<any>(oidcDiscovery.token_endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: clientId,
        refresh_token: refreshToken,
      }).toString(),
    });

    accessToken = tokenResponse.access_token;

    // Persist a rotated refresh token back into the session if one was returned.
    const newRefreshToken: string | undefined = tokenResponse.refresh_token;
    if (newRefreshToken && newRefreshToken !== refreshToken) {
      await setUserSession(event, {
        tokens: {
          refresh_token: newRefreshToken,
          expires_at: Date.now() + (tokenResponse.expires_in ?? 300) * 1000,
        },
      });
    }
  } catch {
    console.error("[lookup] Token exchange failed");
    return ids.map((id) => ({ user_id: id, display_name: id }));
  }

  // Call the external user lookup API using the fresh access token.
  try {
    const response = await $fetch<any>(lookupUrl, {
      method: "GET",
      query: { [identifierField]: ids },
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const rawUsers = extractUsers(response, identifierField);

    return ids.map((id) => {
      const match = rawUsers.find((u: any) => String(u[identifierField]) === id);
      const display =
        match?.[displayNameField] ?? match?.[identifierField] ?? id;
      return { user_id: id, display_name: String(display) };
    });
  } catch {
    console.error("[lookup] External API request failed");
    return ids.map((id) => ({ user_id: id, display_name: id }));
  }
});

function extractUsers(data: any, identifier: string): any[] {
  const results: any[] = [];

  const search = (value: any) => {
    if (!value) return;
    if (Array.isArray(value)) {
      value.forEach(search);
      return;
    }
    if (typeof value === "object") {
      if (Object.prototype.hasOwnProperty.call(value, identifier)) {
        results.push(value);
      }
      Object.values(value).forEach(search);
    }
  };

  search(data);
  return results;
}
