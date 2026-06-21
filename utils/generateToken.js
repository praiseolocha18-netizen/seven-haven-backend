/**
 * utils/generateToken.js
 * JWT generation helper
 */

const jwt = require('jsonwebtoken');

/**
 * Generate a signed JWT for a user
 * @param {string} id  — Mongoose user _id
 * @returns {string}   — signed token
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '30d',
  });
};

module.exports = generateToken;
