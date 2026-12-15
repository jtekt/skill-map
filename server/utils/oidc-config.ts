import type { H3Event } from "h3";

interface OidcDiscovery {
  token_endpoint: string;
  authorization_endpoint: string;
  userinfo_endpoint?: string;
}

let cached: OidcDiscovery | null = null;

export async function getOidcConfig(
  event: H3Event,
): Promise<OidcDiscovery | null> {
  if (cached) return cached;

  const config = useRuntimeConfig(event);
  const url = (config as any).oauth?.oidc?.openidConfig as string | undefined;

  if (!url || typeof url !== "string") return null;

  try {
    cached = await $fetch<OidcDiscovery>(url);
    return cached;
  } catch {
    console.error("[oidc-config] Failed to fetch OIDC discovery document");
    return null;
  }
}
