/**
 * Email service utility for sending transactional emails
 * Supports Resend (production) and console logging (development)
 */

interface SendPasswordResetEmailParams {
  email: string;
  resetToken: string;
}

/**
 * Sends a password reset email with a reset link
 * In development: logs to console
 * In production: sends via Resend (or SendGrid)
 */
export async function sendPasswordResetEmail({
  email,
  resetToken,
}: SendPasswordResetEmailParams): Promise<void> {
  const resetUrl = `${process.env.NEXTAUTH_URL}/reset-password/confirm?token=${resetToken}`;

  const emailContent = {
    to: email,
    subject: 'LifeToken - 비밀번호 재설정',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .container {
              background-color: #f9fafb;
              border-radius: 8px;
              padding: 30px;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
            }
            .button {
              display: inline-block;
              background-color: #2563eb;
              color: #ffffff !important;
              text-decoration: none;
              padding: 12px 24px;
              border-radius: 6px;
              font-weight: 600;
              margin: 20px 0;
            }
            .footer {
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #e5e7eb;
              font-size: 14px;
              color: #6b7280;
            }
            .warning {
              background-color: #fef3c7;
              border-left: 4px solid #f59e0b;
              padding: 12px;
              margin: 20px 0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>비밀번호 재설정</h1>
            </div>

            <p>안녕하세요,</p>

            <p>LifeToken 계정의 비밀번호 재설정을 요청하셨습니다. 아래 버튼을 클릭하여 새 비밀번호를 설정하세요.</p>

            <div style="text-align: center;">
              <a href="${resetUrl}" class="button">비밀번호 재설정하기</a>
            </div>

            <p>또는 아래 링크를 복사하여 브라우저에 붙여넣으세요:</p>
            <p style="word-break: break-all; color: #2563eb;">${resetUrl}</p>

            <div class="warning">
              <strong>⏰ 중요:</strong> 이 링크는 <strong>1시간 후</strong>에 만료됩니다.
            </div>

            <p>비밀번호 재설정을 요청하지 않으셨다면 이 이메일을 무시하셔도 됩니다. 계정은 안전하게 보호됩니다.</p>

            <div class="footer">
              <p>
                이 이메일은 자동으로 발송되었습니다. 답장하지 마세요.<br>
                © ${new Date().getFullYear()} LifeToken. All rights reserved.
              </p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
LifeToken 비밀번호 재설정

안녕하세요,

LifeToken 계정의 비밀번호 재설정을 요청하셨습니다.

아래 링크를 클릭하여 새 비밀번호를 설정하세요:
${resetUrl}

⏰ 중요: 이 링크는 1시간 후에 만료됩니다.

비밀번호 재설정을 요청하지 않으셨다면 이 이메일을 무시하셔도 됩니다.

© ${new Date().getFullYear()} LifeToken
    `.trim(),
  };

  // Development: Log to console
  if (process.env.NODE_ENV !== 'production') {
    console.log('📧 [DEV] Password Reset Email');
    console.log('To:', emailContent.to);
    console.log('Subject:', emailContent.subject);
    console.log('Reset URL:', resetUrl);
    console.log('Token:', resetToken);
    console.log('---');
    return;
  }

  // Production: Send via Resend
  // Note: Install Resend package with: npm install resend
  try {
    // Check if Resend is configured
    if (!process.env.EMAIL_SERVICE_API_KEY) {
      console.warn('⚠️ EMAIL_SERVICE_API_KEY not configured. Email not sent.');
      return;
    }

    // Lazy import Resend to avoid errors in development
    const { Resend } = await import('resend');
    const resend = new Resend(process.env.EMAIL_SERVICE_API_KEY);

    await resend.emails.send({
      from: 'LifeToken <noreply@lifetoken.com>',
      to: emailContent.to,
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text,
    });

    console.log('✅ Password reset email sent to:', email);
  } catch (error) {
    console.error('❌ Failed to send password reset email:', error);
    // Don't throw error - fail gracefully
    // In production, you might want to log this to Sentry or similar
  }
}
