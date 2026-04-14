import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';

export const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(403).json({ message: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    
    // Both sign and verify must use the same key format
    const secret = Buffer.from(process.env.JWT_SECRET, 'base64');
    
    const decoded = jwt.verify(token, secret);
    
    // Spring Boot JwtAuthenticationFilter usually sets the UserDetails in context based on the username.
    // Let's fetch the user to attach to req.user.
    const user = await prisma.users.findUnique({
      where: { username: decoded.sub } 
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('JWT Error:', error);
    return res.status(403).json({ message: 'Invalid or expired token' });
  }
};
