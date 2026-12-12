/**
 * Standard success response: { success, message, data }.
 */
const sendSuccess = (res, { statusCode = 200, message = 'OK', data = null } = {}) =>
  res.status(statusCode).json({ success: true, message, data });

/**
 * Page-based list response: { success, data, page, limit, total, totalPages }.
 */
const sendPaginated = (res, { data, page, limit, total }) =>
  res.status(200).json({
    success: true,
    data,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });

module.exports = { sendSuccess, sendPaginated };
