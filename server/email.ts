import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL = 'Newsably <onboarding@resend.dev>';

export async function sendPasswordResetEmail(
  toEmail: string,
  resetToken: string,
  baseUrl: string
): Promise<{ success: boolean; error?: string }> {
  const resetUrl = `${baseUrl}/reset-password?token=${resetToken}`;
  
  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [toEmail],
      subject: 'Reset your Newsably password',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 0; background-color: #F8F9FA;">
          <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <div style="background: white; border-radius: 16px; padding: 40px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
              <div style="text-align: center; margin-bottom: 32px;">
                <div style="width: 56px; height: 56px; background: #1F6FEB; border-radius: 16px; display: inline-flex; align-items: center; justify-content: center;">
                  <span style="color: white; font-size: 24px;">N</span>
                </div>
              </div>
              
              <h1 style="color: #0F172A; font-size: 24px; font-weight: 600; text-align: center; margin: 0 0 16px 0;">
                Reset your password
              </h1>
              
              <p style="color: #64748B; font-size: 16px; line-height: 1.6; text-align: center; margin: 0 0 32px 0;">
                We received a request to reset your password. Click the button below to create a new password.
              </p>
              
              <div style="text-align: center; margin-bottom: 32px;">
                <a href="${resetUrl}" style="display: inline-block; background: #1F6FEB; color: white; text-decoration: none; padding: 14px 32px; border-radius: 12px; font-weight: 500; font-size: 16px;">
                  Reset Password
                </a>
              </div>
              
              <p style="color: #94A3B8; font-size: 14px; text-align: center; margin: 0 0 16px 0;">
                This link will expire in 1 hour.
              </p>
              
              <p style="color: #94A3B8; font-size: 14px; text-align: center; margin: 0;">
                If you didn't request a password reset, you can safely ignore this email.
              </p>
              
              <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 32px 0;">
              
              <p style="color: #CBD5E1; font-size: 12px; text-align: center; margin: 0;">
                If the button doesn't work, copy and paste this link into your browser:
                <br>
                <a href="${resetUrl}" style="color: #1F6FEB; text-decoration: none; word-break: break-all;">${resetUrl}</a>
              </p>
            </div>
          </div>
        </body>
        </html>
      `,
    });
    
    if (error) {
      console.error('Resend error:', error);
      return { success: false, error: error.message };
    }
    
    console.log('Password reset email sent:', data?.id);
    return { success: true };
  } catch (error) {
    console.error('Failed to send email:', error);
    return { success: false, error: 'Failed to send email' };
  }
}
