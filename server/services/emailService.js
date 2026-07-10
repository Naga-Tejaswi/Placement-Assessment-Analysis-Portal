import { getTransporter } from '../config/email.js';

export const sendNotificationEmail = async (email, name, week, marks) => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_USER || 'noreply@assessment-portal.com',
      to: email,
      subject: `Assessment Marks Updated - ${week}`,
      html: `
        <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px;">
          <div style="background-color: white; border-radius: 8px; padding: 30px; max-width: 500px; margin: 0 auto;">
            <h2 style="color: #333;">Placement Assessment Analysis Portal</h2>
            <h3 style="color: #2196F3;">Assessment Marks Updated</h3>
            
            <p style="color: #666;">Hi ${name},</p>
            
            <p style="color: #666;">Your marks for <strong>${week}</strong> have been updated!</p>
            
            <div style="background-color: #f0f7ff; border-left: 4px solid #2196F3; padding: 15px; margin: 20px 0; border-radius: 4px;">
              <p style="margin: 5px 0; color: #333;"><strong>Total Score:</strong> ${Math.round(marks)}/100</p>
            </div>
            
            <p style="color: #666;">Please login to the portal to view your detailed results and performance analytics.</p>
            
            <p style="color: #999; font-size: 12px; margin-top: 30px;">Best regards,<br>Placement Assessment Analysis Portal Team</p>
          </div>
        </div>
      `,
    };

    const transporter = getTransporter();
    await transporter.sendMail(mailOptions);
    console.log(`Notification email sent to ${email}`);
  } catch (error) {
    console.error('Error sending notification email:', error);
  }
};
