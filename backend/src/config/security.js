const {readSecret} = require('../db');
const jwtSecret = readSecret('JWT_SECRET');
const cookieName = 'aulanexo_session';
const maxAge = 8 * 60 * 60 * 1000;
const cookieOptions = {
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === 'true',
  sameSite: 'strict',
  path: '/',
  maxAge
};

module.exports={jwtSecret,cookieName,cookieOptions};
