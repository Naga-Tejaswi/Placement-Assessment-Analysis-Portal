import jwt from 'jsonwebtoken';

export const generateToken = (userId, userType) => {
  return jwt.sign(
    {
      id: userId,
      userType: userType,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRE || '7d',
    }
  );
};

export const generateRefreshToken = (userId, userType) => {
  return jwt.sign(
    {
      id: userId,
      userType: userType,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: '30d',
    }
  );
};

export const verifyTokenAsync = (token, secret) => {
  return new Promise((resolve, reject) => {
    jwt.verify(token, secret, (err, decoded) => {
      if (err) {
        reject(err);
      } else {
        resolve(decoded);
      }
    });
  });
};
