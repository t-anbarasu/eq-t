import nodemailer from "nodemailer";

const smtpPort = parseInt(process.env.SMTP_PORT || "465");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: smtpPort,
  secure: smtpPort === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  tls: {
    rejectUnauthorized: false,
  },
  connectionTimeout: 30000,
  greetingTimeout: 30000,
  socketTimeout: 30000,
});

const FROM_EMAIL = "admin@eq-t.app";
const FROM_NAME = "EQ-T";
const APP_URL = process.env.APP_URL || "https://eq-t.app";

export async function sendPasswordResetEmail(to: string, resetToken: string, userName?: string): Promise<boolean> {
  const resetLink = `${APP_URL}/reset-password?token=${resetToken}`;
  
  const mailOptions = {
    from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
    to,
    subject: "Reset Your EQ-T Password",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #6366f1; margin: 0;">EQ-T</h1>
          <p style="color: #6b7280; margin: 5px 0;">Build Your EQ through Micro-practices</p>
        </div>
        
        <h2 style="color: #1f2937;">Password Reset Request</h2>
        
        <p style="color: #4b5563; line-height: 1.6;">
          Hi${userName ? ` ${userName}` : ""},
        </p>
        
        <p style="color: #4b5563; line-height: 1.6;">
          We received a request to reset your password. Click the button below to create a new password:
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetLink}" 
             style="background-color: #6366f1; color: white; padding: 12px 30px; 
                    text-decoration: none; border-radius: 6px; display: inline-block;
                    font-weight: 500;">
            Reset Password
          </a>
        </div>
        
        <p style="color: #6b7280; font-size: 14px; line-height: 1.6;">
          This link will expire in 1 hour. If you didn't request this reset, you can safely ignore this email.
        </p>
        
        <p style="color: #6b7280; font-size: 14px; line-height: 1.6;">
          If the button doesn't work, copy and paste this link into your browser:<br>
          <a href="${resetLink}" style="color: #6366f1; word-break: break-all;">${resetLink}</a>
        </p>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #9ca3af; font-size: 12px; text-align: center;">
          This email was sent by EQ-T. Please do not reply to this email.
        </p>
      </div>
    `,
    text: `
Hi${userName ? ` ${userName}` : ""},

We received a request to reset your EQ-T password.

Click this link to reset your password: ${resetLink}

This link will expire in 1 hour. If you didn't request this reset, you can safely ignore this email.

- The EQ-T Team
    `.trim(),
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Password reset email sent to ${to}`);
    return true;
  } catch (error) {
    console.error("Failed to send password reset email:", error);
    return false;
  }
}

export async function sendWelcomeEmail(to: string, userName: string): Promise<boolean> {
  const mailOptions = {
    from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
    to,
    subject: "Welcome to EQ-T!",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #6366f1; margin: 0;">EQ-T</h1>
          <p style="color: #6b7280; margin: 5px 0;">Build Your EQ through Micro-practices</p>
        </div>
        
        <h2 style="color: #1f2937;">Welcome to EQ-T, ${userName}!</h2>
        
        <p style="color: #4b5563; line-height: 1.6;">
          Thank you for joining EQ-T. You're now part of a community dedicated to building emotional intelligence through daily micro-practices.
        </p>
        
        <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #1f2937; margin-top: 0;">Getting Started:</h3>
          <ol style="color: #4b5563; line-height: 1.8; padding-left: 20px;">
            <li>Select the EQ skills you want to develop</li>
            <li>Complete daily micro-practices (just 2-5 minutes each)</li>
            <li>Earn XP and maintain your streak</li>
            <li>Track your progress and unlock achievements</li>
          </ol>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${APP_URL}/dashboard" 
             style="background-color: #6366f1; color: white; padding: 12px 30px; 
                    text-decoration: none; border-radius: 6px; display: inline-block;
                    font-weight: 500;">
            Start Your Journey
          </a>
        </div>
        
        <p style="color: #4b5563; line-height: 1.6;">
          Consistency is key! Even small daily practices can lead to significant growth in your emotional intelligence over time.
        </p>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #9ca3af; font-size: 12px; text-align: center;">
          This email was sent by EQ-T. Please do not reply to this email.
        </p>
      </div>
    `,
    text: `
Welcome to EQ-T, ${userName}!

Thank you for joining EQ-T. You're now part of a community dedicated to building emotional intelligence through daily micro-practices.

Getting Started:
1. Select the EQ skills you want to develop
2. Complete daily micro-practices (just 2-5 minutes each)
3. Earn XP and maintain your streak
4. Track your progress and unlock achievements

Visit your dashboard to begin: ${APP_URL}/dashboard

Consistency is key! Even small daily practices can lead to significant growth in your emotional intelligence over time.

- The EQ-T Team
    `.trim(),
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Welcome email sent to ${to}`);
    return true;
  } catch (error) {
    console.error("Failed to send welcome email:", error);
    return false;
  }
}

export async function verifyEmailConnection(): Promise<boolean> {
  try {
    await transporter.verify();
    console.log("Email server connection verified");
    return true;
  } catch (error) {
    console.error("Email server connection failed:", error);
    return false;
  }
}
