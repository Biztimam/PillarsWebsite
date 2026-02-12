// Email service for sending notifications using Resend
import { Hono } from "npm:hono";

const RESEND_API_URL = "https://api.resend.com/emails";

// Email configuration
// TESTING MODE: Using 'onboarding@resend.dev' - can only send to charlesbalila369@gmail.com
// PRODUCTION MODE: Verify your domain at https://resend.com/domains
// Then update to: 'Pillars Ministry <noreply@yourdomain.com>'
const DEFAULT_FROM_EMAIL =
  "Pillars Ministry <onboarding@pillarsministry.co.ke>";

// ⚠️ IMPORTANT: Set TESTING_MODE to false when ready for production
// In testing mode (using onboarding@resend.dev), emails can only be sent to this address
const TESTING_MODE = false;
const TESTING_EMAIL = "charlesbalila369@gmail.com";

// Base URL for the website (used for unsubscribe links)
// ⚠️ UPDATE THIS to your actual domain when deploying
const WEBSITE_BASE_URL = "https://pillarsministry.co.ke"; // Your actual domain

interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
}

/**
 * Generate an unsubscribe token for a subscriber
 */
export function generateUnsubscribeToken(
  subscriberId: string,
  email: string,
): string {
  // Simple token generation using base64 encoding
  // In production, consider using a more secure method with HMAC
  const data = JSON.stringify({
    id: subscriberId,
    email,
    timestamp: Date.now(),
  });
  return btoa(data);
}

/**
 * Verify and decode an unsubscribe token
 */
export function verifyUnsubscribeToken(
  token: string,
): { id: string; email: string } | null {
  try {
    const decoded = atob(token);
    const data = JSON.parse(decoded);
    if (data.id && data.email) {
      return { id: data.id, email: data.email };
    }
    return null;
  } catch (error) {
    console.error("Invalid unsubscribe token:", error);
    return null;
  }
}

/**
 * Send an email using Resend API
 */
export async function sendEmail(
  options: EmailOptions,
): Promise<{ success: boolean; error?: string }> {
  const apiKey = Deno.env.get("RESEND_API_KEY");

  if (!apiKey) {
    console.error("RESEND_API_KEY not configured");
    return {
      success: false,
      error: "Email service not configured",
    };
  }

  // In testing mode, only send to the testing email
  let recipients = options.to;
  if (TESTING_MODE) {
    recipients = TESTING_EMAIL;
    console.log(
      `[TESTING MODE] Redirecting email to ${TESTING_EMAIL} instead of:`,
      options.to,
    );
    console.log(
      `[TESTING MODE] Original subject: ${options.subject}`,
    );
  }

  try {
    const response = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: options.from || DEFAULT_FROM_EMAIL,
        to: recipients,
        subject: options.subject,
        html: options.html,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("Resend API error:", error);
      return { success: false, error: "Failed to send email" };
    }

    const result = await response.json();
    console.log(`Email sent successfully: ${result.id}`);
    return { success: true };
  } catch (error) {
    console.error("Error sending email:", error);
    return { success: false, error: "Failed to send email" };
  }
}

/**
 * Send a welcome email to a new subscriber
 */
export async function sendWelcomeEmail(
  email: string,
  name?: string,
): Promise<{ success: boolean; error?: string }> {
  const displayName = name || "Friend";

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
          .footer { background: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px; }
          .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0; }
          .highlight { background: #dbeafe; padding: 15px; border-left: 4px solid #2563eb; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0; font-size: 28px;">Welcome to Pillars Ministry!</h1>
          </div>
          <div class="content">
            <h2>Hello ${displayName},</h2>
            <p>Thank you for subscribing to our newsletter! We're thrilled to have you as part of our growing community.</p>
            
            <div class="highlight">
              <strong>What you'll receive:</strong>
              <ul style="margin: 10px 0; padding-left: 20px;">
                <li>🎧 New teaching releases and sermon notifications</li>
                <li>📝 Latest blog posts and ministry updates</li>
                <li>🙏 Prayer requests and spiritual encouragement</li>
                <li>📅 Upcoming events and special announcements</li>
              </ul>
            </div>

            <p>We're committed to providing you with quality content that strengthens your faith and helps you grow spiritually.</p>

            <p style="text-align: center;">
              <a href="https://pillarsministry.co.ke" class="button">Visit Our Website</a>
            </p>

            <p>If you have any questions or prayer requests, feel free to reach out to us anytime.</p>

            <p>Blessings,<br><strong>The Pillars Ministry Team</strong></p>
          </div>
          <div class="footer">
            <p>You're receiving this email because you subscribed to Pillars Ministry.</p>
            <p>© ${new Date().getFullYear()} Pillars Ministry. All rights reserved.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({
    to: email,
    subject:
      "Welcome to Pillars Ministry - Thank You for Subscribing! 🎉",
    html,
  });
}

/**
 * Send new teaching notification to all subscribers
 */
export async function sendNewTeachingNotification(
  subscribers: { id: string; email: string; name?: string }[],
  teaching: {
    title: string;
    description: string;
    speaker: string;
    theme: string;
    category: string;
    url: string;
  },
): Promise<{
  success: boolean;
  error?: string;
  successCount?: number;
  failCount?: number;
}> {
  if (subscribers.length === 0) {
    return { success: true, successCount: 0, failCount: 0 };
  }

  // In testing mode, log subscriber count
  if (TESTING_MODE) {
    console.log(
      `[TESTING MODE] Would notify ${subscribers.length} subscribers`,
    );
    console.log(
      `[TESTING MODE] Sending individual test emails instead`,
    );
  }

  let successCount = 0;
  let failCount = 0;

  // Send individual emails to each subscriber to prevent email addresses from being visible to others
  // Add delay to respect Resend's rate limit of 2 requests per second
  for (let i = 0; i < subscribers.length; i++) {
    const subscriber = subscribers[i];
    try {
      // Add delay between emails to respect rate limits (500ms = 2 per second)
      if (i > 0) {
        await new Promise(resolve => setTimeout(resolve, 600)); // 600ms to be safe
      }

      // Generate unique unsubscribe token for this subscriber
      const unsubscribeToken = generateUnsubscribeToken(
        subscriber.id,
        subscriber.email,
      );
      const unsubscribeUrl = `${WEBSITE_BASE_URL}/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;

      const displayName = subscriber.name || "Friend";

      const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
              .content { background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
              .footer { background: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px; }
              .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0; }
              .teaching-card { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0; }
              .badge { display: inline-block; padding: 4px 12px; background: #dbeafe; color: #1e40af; border-radius: 12px; font-size: 12px; margin-right: 8px; }
              .unsubscribe { color: #6b7280; text-decoration: underline; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1 style="margin: 0; font-size: 28px;">🎧 New Teaching Available!</h1>
              </div>
              <div class="content">
                <h2>Hello ${displayName},</h2>
                <p>We're excited to share a new teaching with you:</p>
                
                <div class="teaching-card">
                  <h3 style="margin-top: 0; color: #1e40af;">${teaching.title}</h3>
                  <p style="margin: 10px 0;">
                    <span class="badge">${teaching.theme}</span>
                    <span class="badge">${teaching.category}</span>
                  </p>
                  <p><strong>Speaker:</strong> ${teaching.speaker}</p>
                  <p style="color: #4b5563;">${teaching.description}</p>
                </div>

                <p style="text-align: center;">
                  <a href="${teaching.url}" class="button">Listen Now</a>
                </p>

                <p>We pray this teaching blesses you and strengthens your walk with God.</p>

                <p>Blessings,<br><strong>The Pillars Ministry Team</strong></p>
              </div>
              <div class="footer">
                <p>You're receiving this email because you subscribed to Pillars Ministry updates.</p>
                <p><a href="${unsubscribeUrl}" class="unsubscribe">Unsubscribe from these emails</a></p>
                <p>© ${new Date().getFullYear()} Pillars Ministry. All rights reserved.</p>
              </div>
            </div>
          </body>
        </html>
      `;

      const result = await sendEmail({
        to: subscriber.email,
        subject: `New Teaching: ${teaching.title}`,
        html,
      });

      if (result.success) {
        successCount++;
        if (TESTING_MODE) {
          console.log(`✓ Email sent to ${subscriber.email}`);
        }
      } else {
        failCount++;
        console.error(
          `✗ Failed to send email to ${subscriber.email}: ${result.error}`,
        );
      }
    } catch (error) {
      failCount++;
      console.error(
        `✗ Error sending email to ${subscriber.email}:`,
        error,
      );
    }
  }

  console.log(
    `Teaching notification complete: ${successCount} succeeded, ${failCount} failed out of ${subscribers.length} total`,
  );

  return {
    success: failCount === 0,
    successCount,
    failCount,
    error:
      failCount > 0
        ? `${failCount} emails failed to send`
        : undefined,
  };
}

/**
 * Send new blog post notification to all subscribers
 */
export async function sendNewBlogNotification(
  subscribers: { id: string; email: string; name?: string }[],
  blog: {
    title: string;
    excerpt: string;
    author: string;
    category: string;
    image?: string;
    url: string;
  },
): Promise<{
  success: boolean;
  error?: string;
  successCount?: number;
  failCount?: number;
}> {
  if (subscribers.length === 0) {
    return { success: true, successCount: 0, failCount: 0 };
  }

  // In testing mode, log subscriber count
  if (TESTING_MODE) {
    console.log(
      `[TESTING MODE] Would notify ${subscribers.length} subscribers`,
    );
    console.log(
      `[TESTING MODE] Sending individual test emails instead`,
    );
  }

  let successCount = 0;
  let failCount = 0;

  const imageHtml = blog.image
    ? `<img src="${blog.image}" alt="${blog.title}" style="width: 100%; height: auto; border-radius: 8px; margin-bottom: 15px;" />`
    : "";

  // Send individual emails to each subscriber to prevent email addresses from being visible to others
  // Add delay to respect Resend's rate limit of 2 requests per second
  for (let i = 0; i < subscribers.length; i++) {
    const subscriber = subscribers[i];
    try {
      // Add delay between emails to respect rate limits (500ms = 2 per second)
      if (i > 0) {
        await new Promise(resolve => setTimeout(resolve, 600)); // 600ms to be safe
      }

      // Generate unique unsubscribe token for this subscriber
      const unsubscribeToken = generateUnsubscribeToken(
        subscriber.id,
        subscriber.email,
      );
      const unsubscribeUrl = `${WEBSITE_BASE_URL}/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;

      const displayName = subscriber.name || "Friend";

      const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
              .content { background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
              .footer { background: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px; }
              .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0; }
              .blog-card { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0; }
              .badge { display: inline-block; padding: 4px 12px; background: #dbeafe; color: #1e40af; border-radius: 12px; font-size: 12px; margin-right: 8px; }
              .unsubscribe { color: #6b7280; text-decoration: underline; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1 style="margin: 0; font-size: 28px;">📝 New Blog Post!</h1>
              </div>
              <div class="content">
                <h2>Hello ${displayName},</h2>
                <p>Check out our latest blog post:</p>
                
                <div class="blog-card">
                  ${imageHtml}
                  <h3 style="margin-top: 0; color: #1e40af;">${blog.title}</h3>
                  <p style="margin: 10px 0;">
                    <span class="badge">${blog.category}</span>
                  </p>
                  <p><strong>By:</strong> ${blog.author}</p>
                  <p style="color: #4b5563;">${blog.excerpt}</p>
                </div>

                <p style="text-align: center;">
                  <a href="${blog.url}" class="button">Read More</a>
                </p>

                <p>We hope you find this article encouraging and insightful.</p>

                <p>Blessings,<br><strong>The Pillars Ministry Team</strong></p>
              </div>
              <div class="footer">
                <p>You're receiving this email because you subscribed to Pillars Ministry updates.</p>
                <p><a href="${unsubscribeUrl}" class="unsubscribe">Unsubscribe from these emails</a></p>
                <p>© ${new Date().getFullYear()} Pillars Ministry. All rights reserved.</p>
              </div>
            </div>
          </body>
        </html>
      `;

      const result = await sendEmail({
        to: subscriber.email,
        subject: `New Blog Post: ${blog.title}`,
        html,
      });

      if (result.success) {
        successCount++;
        if (TESTING_MODE) {
          console.log(`✓ Email sent to ${subscriber.email}`);
        }
      } else {
        failCount++;
        console.error(
          `✗ Failed to send email to ${subscriber.email}: ${result.error}`,
        );
      }
    } catch (error) {
      failCount++;
      console.error(
        `✗ Error sending email to ${subscriber.email}:`,
        error,
      );
    }
  }

  console.log(
    `Blog notification complete: ${successCount} succeeded, ${failCount} failed out of ${subscribers.length} total`,
  );

  return {
    success: failCount === 0,
    successCount,
    failCount,
    error:
      failCount > 0
        ? `${failCount} emails failed to send`
        : undefined,
  };
}

/**
 * Send contact form notification to ministry admin
 */
export async function sendContactNotification(
  contactData: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
    type: string;
  },
  adminEmail: string = 'charlesbalila369@gmail.com'
): Promise<{ success: boolean; error?: string }> {
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
          .footer { background: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px; }
          .info-row { margin: 15px 0; padding: 12px; background: #f9fafb; border-left: 4px solid #2563eb; }
          .label { font-weight: bold; color: #1e40af; }
          .message-box { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0; }
          .badge { display: inline-block; padding: 4px 12px; background: #dbeafe; color: #1e40af; border-radius: 12px; font-size: 12px; margin-right: 8px; text-transform: uppercase; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0; font-size: 28px;">📬 New Contact Form Submission</h1>
          </div>
          <div class="content">
            <p style="margin-bottom: 20px;">
              <span class="badge">${contactData.type}</span>
              <span style="color: #6b7280; font-size: 14px;">Received ${new Date().toLocaleString()}</span>
            </p>
            
            <div class="info-row">
              <span class="label">Name:</span> ${contactData.name}
            </div>
            
            <div class="info-row">
              <span class="label">Email:</span> 
              <a href="mailto:${contactData.email}" style="color: #2563eb;">${contactData.email}</a>
            </div>
            
            ${contactData.phone ? `
              <div class="info-row">
                <span class="label">Phone:</span> 
                <a href="tel:${contactData.phone}" style="color: #2563eb;">${contactData.phone}</a>
              </div>
            ` : ''}
            
            <div class="info-row">
              <span class="label">Subject:</span> ${contactData.subject}
            </div>
            
            <div class="message-box">
              <h3 style="margin-top: 0; color: #1e40af;">Message:</h3>
              <p style="white-space: pre-wrap; color: #4b5563;">${contactData.message}</p>
            </div>

            <p style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 14px;">
              💡 <strong>Next steps:</strong> You can reply directly to this email or contact the person using the information above.
            </p>
          </div>
          <div class="footer">
            <p>This notification was sent from your Pillars Ministry website contact form.</p>
            <p>© ${new Date().getFullYear()} Pillars Ministry. All rights reserved.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({
    to: adminEmail,
    subject: `[Pillars Ministry] New ${contactData.type} inquiry from ${contactData.name}`,
    html,
  });
}