const authService = require('../services/authService');

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const result = await authService.loginAdmin(email, password);
    if (!result) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }
    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    await authService.logoutAdmin(req.token, req.tokenExp);
    return res.json({
      success: true,
      message: 'Signed out successfully. Session token has been revoked.',
    });
  } catch (err) {
    return next(err);
  }
}

async function getCurrentUser(req, res, next) {
  try {
    const user = await authService.getAdminProfile(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account no longer exists.',
      });
    }
    return res.json({ success: true, data: user });
  } catch (err) {
    return next(err);
  }
}

module.exports = { login, logout, getCurrentUser };
