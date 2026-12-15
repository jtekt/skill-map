export function useIsAdmin() {
  const config = useRuntimeConfig();
  const { user } = useUserSession();

  return computed<boolean>(() => {
    const adminRole = config.public.skillMapAdminRole?.trim();

    // Admin authorization is disabled — everyone has full access.
    // The scope var is private (server-only); only the role is needed here.
    if (!adminRole) return true;

    return user.value?.isAdmin === true;
  });
}
