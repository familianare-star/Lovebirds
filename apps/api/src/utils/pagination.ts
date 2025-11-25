export const parsePagination = (pageRaw?: string, limitRaw?: string) => {
  const page = Math.max(1, Number(pageRaw) || 1);
  const limit = Math.min(100, Math.max(1, Number(limitRaw) || 20));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};
