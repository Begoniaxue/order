const jwt = require('jsonwebtoken');

const auth = (roles = []) => {
  return (req, res, next) => {
    try {
      const token = req.header('Authorization')?.replace('Bearer ', '');
      
      if (!token) {
        return res.status(401).json({ message: '未授权访问，请先登录' });
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      if (decoded.role === 'admin') {
        req.admin = { ...decoded, _id: decoded.adminId || decoded.id };
      } else if (decoded.role === 'member') {
        req.member = { ...decoded, _id: decoded.memberId };
      } else if (decoded.role === 'customer') {
        req.customer = { ...decoded, _id: decoded.customerId };
      }

      if (roles.length > 0) {
        if (!roles.includes(decoded.role)) {
          return res.status(403).json({ message: '权限不足' });
        }
      }

      next();
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({ message: '登录已过期，请重新登录' });
      }
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({ message: '无效的token，请重新登录' });
      }
      res.status(401).json({ message: '认证失败，请重新登录' });
    }
  };
};

module.exports = auth;

