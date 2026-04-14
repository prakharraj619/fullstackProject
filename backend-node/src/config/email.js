import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

export const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: parseInt(process.env.MAIL_PORT || '2525'),
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS
  }
});

// Since the Java code uses EmailService.sendEmail, we will expose a helper here.
export const sendEmail = async (to, subject, html) => {
  try {
    await transporter.sendMail({
      from: '"ArtTrident Support" <noreply@arttrident.com>',
      to,
      subject,
      html
    });
  } catch (error) {
    console.error('Email send failed:', error);
  }
};
