import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import prisma from '../config/prisma.js';
import { sendEmail } from '../config/email.js';

const JWT_EXPIRES_IN = '24h';

const generateToken = (user) => {
  // To match Java: extraClaims.put("role", "ROLE_" + user.role); extraClaims.put("username", ...); extraClaims.put("email", ...);
  const payload = {
    role: `ROLE_${user.role}`,
    username: user.username,
    email: user.email,
  };
  
  // Create HMAC-SHA key matching Java backend. Java uses Base64 decoded secret.
  const signKey = Buffer.from(process.env.JWT_SECRET, 'base64');
  console.log("Generating token. Secret hex:", signKey.toString('hex'));

  return jwt.sign(payload, signKey, {
    subject: user.username,
    expiresIn: JWT_EXPIRES_IN,
  });
};

export const register = async (req, res) => {
  try {
    const { username, email, password, role } = req.body;
    
    const existingUser = await prisma.users.findFirst({
        where: {
            OR: [{ email }, { username }]
        }
    });

    if (existingUser) {
        return res.status(400).json({ message: "Username or email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const initialStatus = role === 'ARTIST' ? 'UNVERIFIED' : 'VERIFIED';

    const newUser = await prisma.users.create({
      data: {
        username,
        email,
        password: hashedPassword,
        role: role || 'VIEWER',
        status: initialStatus,
        is_verified: false,
        created_at: new Date(),
      }
    });

    // Verification Token logic
    const tokenStr = crypto.randomUUID();
    const expiry = new Date();
    expiry.setHours(expiry.getHours() + 24);

    await prisma.verification_tokens.create({
      data: {
        token: tokenStr,
        user_id: newUser.id,
        expiry_date: expiry,
      }
    });

    // Send email
    const verifyLink = `http://localhost:8080/api/v1/auth/verify?token=${tokenStr}`;
    const emailBody = `
      <h1>Confirm your email</h1>
      <p>Please click the link below to verify your account:</p>
      <a href="${verifyLink}">${verifyLink}</a>
    `;
    await sendEmail(email, "Verify your email - ArtTrident", emailBody);

    const token = generateToken(newUser);
    return res.json({ token });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const authenticate = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.users.findUnique({ where: { email } });
    
    if (!user) {
      return res.status(403).json({ message: 'Invalid credentials' });
    }

    // Since users may have passwords hashed by Spring Boot (BCrypt), bcryptjs perfectly supports verifying them.
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(403).json({ message: 'Invalid credentials' });
    }

    const token = generateToken(user);
    res.json({ token });
  } catch (error) {
    console.error('Authenticate error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) {
        return res.status(400).send("Token is required");
    }

    const verificationToken = await prisma.verification_tokens.findUnique({
      where: { token }
    });

    if (!verificationToken) {
      // In Java, it returns 404 (implied from exception or just string)
      return res.status(400).send("Invalid token");
    }

    if (new Date() > verificationToken.expiry_date) {
      return res.status(400).send("Token expired");
    }

    const user = await prisma.users.findUnique({
      where: { id: verificationToken.user_id }
    });

    if (!user) {
        return res.status(400).send("User not found");
    }

    await prisma.users.update({
      where: { id: user.id },
      data: {
        is_verified: true,
        status: user.role === 'ARTIST' ? 'VERIFIED' : user.status
      }
    });

    // Optionally delete token
    await prisma.verification_tokens.delete({
       where: { id: verificationToken.id }
    });

    res.send("Email verified successfully");
  } catch (error) {
    console.error('Verify error:', error);
    res.status(500).json({ error: error.message });
  }
};
