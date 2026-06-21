/**
 * utils/helpers.js
 * Reusable helper utilities
 */

/**
 * Build pagination metadata
 */
const paginate = (page, limit, total) => {
  const currentPage  = parseInt(page)  || 1;
  const itemsPerPage = parseInt(limit) || 10;
  const totalPages   = Math.ceil(total / itemsPerPage);
  const skip         = (currentPage - 1) * itemsPerPage;

  return {
    skip,
    limit: itemsPerPage,
    meta: {
      total,
      page:      currentPage,
      limit:     itemsPerPage,
      totalPages,
      hasNext:   currentPage < totalPages,
      hasPrev:   currentPage > 1,
    },
  };
};

/**
 * Build food query filters from query params
 */
const buildFoodQuery = (query) => {
  const filter = {};

  if (query.category)   filter.category    = query.category;
  if (query.available === 'true')  filter.isAvailable = true;
  if (query.featured  === 'true')  filter.isFeatured  = true;

  if (query.minPrice || query.maxPrice) {
    filter.price = {};
    if (query.minPrice) filter.price.$gte = parseFloat(query.minPrice);
    if (query.maxPrice) filter.price.$lte = parseFloat(query.maxPrice);
  }

  if (query.search) {
    filter.$text = { $search: query.search };
  }

  return filter;
};

/**
 * Build sort object from query string
 * e.g. sort=price or sort=-rating
 */
const buildSort = (sortParam, defaultSort = { createdAt: -1 }) => {
  if (!sortParam) return defaultSort;

  const sort = {};
  const fields = sortParam.split(',');
  fields.forEach(field => {
    if (field.startsWith('-')) {
      sort[field.slice(1)] = -1;
    } else {
      sort[field] = 1;
    }
  });
  return sort;
};

/**
 * Success response wrapper
 */
const successResponse = (res, statusCode, message, data = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    ...data,
  });
};

/**
 * Async route handler wrapper — eliminates try/catch boilerplate
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/**
 * Get full image URL from filename
 */
const getImageUrl = (req, filename) => {
  if (!filename) return '';
  if (filename.startsWith('http')) return filename;
  return `${req.protocol}://${req.get('host')}/uploads/${filename}`;
};

/**
 * Validate MongoDB ObjectId format
 */
const isValidObjectId = (id) => /^[a-fA-F0-9]{24}$/.test(id);

module.exports = {
  paginate,
  buildFoodQuery,
  buildSort,
  successResponse,
  asyncHandler,
  getImageUrl,
  isValidObjectId,
};
