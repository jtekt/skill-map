import { updateSkill } from "~~/server/db/skills";

export default defineEventHandler(async (event) => {
  requireAdmin(event);
  const body = await readBody(event);
  const params = getRouterParams(event);
  return await updateSkill(params, body);
});
