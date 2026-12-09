function parsePagination(queryParams, defaultLimit = 9, maxLimit = 50) {
  const page = Math.max(1, parseInt(queryParams.page, 10) || 1);
  const rawLimit = parseInt(queryParams.limit, 10) || defaultLimit;
  const limit = Math.min(maxLimit, Math.max(1, rawLimit));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function buildPaginationMeta(page, limit, total) {
  const totalCount = Number(total) || 0;
  return {
    page,
    limit,
    total: totalCount,
    totalPages: Math.max(1, Math.ceil(totalCount / limit)),
  };
}

module.exports = { parsePagination, buildPaginationMeta };
