export function useUserLookup() {
  const config = useRuntimeConfig();
  const { isAnonymousId } = useAuthIdentifier();

  const lookupUrl = config.public.userLookup.url as string | undefined;
  const identifierField = config.public.userLookup.identifierField as
    | string
    | undefined;
  const displayNameField = config.public.userLookup.displayNameField as
    | string
    | undefined;

  const shouldLookup = computed(() =>
    Boolean(lookupUrl && identifierField && displayNameField),
  );

  const fetchUsers = async (
    ids: string[],
  ): Promise<{ user_id: string; display_name: string }[]> => {
    if (!ids || ids.length === 0) return [];

    if (!shouldLookup.value)
      return ids.map((id) => ({ user_id: id, display_name: id }));

    // Anonymous IDs are not real user accounts — skip lookup for them.
    const realIds = ids.filter((id) => !isAnonymousId(id));

    let lookupMap: Record<string, string> = {};
    if (realIds.length > 0) {
      try {
        const result = await $fetch<{ user_id: string; display_name: string }[]>(
          "/api/users/lookup",
          { query: { ids: realIds } },
        );
        lookupMap = Object.fromEntries(
          result.map((r) => [r.user_id, r.display_name]),
        );
      } catch (err) {
        console.error("User lookup failed:", err);
      }
    }

    return ids.map((id) => ({
      user_id: id,
      display_name: lookupMap[id] ?? id,
    }));
  };

  return {
    fetchUsers,
  };
}
