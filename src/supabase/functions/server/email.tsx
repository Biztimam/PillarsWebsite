// Email sending utility using Resend API
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const FROM_EMAIL = 'Pillars Ministry <noreply@pillarsministry.co.ke>';

export async function sendEmail(to: string | string[], subject: string, html: string): Promise<boolean> {
  if (!RESEND_API_KEY) {
    console.error('RESEND_API_KEY is not set');
    return false;
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Failed to send email:', error);
      return false;
    }

    const data = await response.json();
    console.log('Email sent successfully:', data.id);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
}

export async function sendWelcomeEmail(email: string, name?: string): Promise<boolean> {
  const subject = 'Welcome to Pillars Ministry Newsletter!';
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
            border-radius: 8px 8px 0 0;
          }
          .content {
            background: #f9f9f9;
            padding: 30px;
            border-radius: 0 0 8px 8px;
          }
          .button {
            display: inline-block;
            background: #667eea;
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            font-size: 12px;
            color: #666;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🎉 Welcome to Pillars Ministry!</h1>
        </div>
        <div class="content">
          <p>Hello ${name || 'Friend'},</p>
          
          <p>Thank you for subscribing to Pillars Ministry newsletter! We're thrilled to have you join our community.</p>
          
          <p>As a subscriber, you'll receive:</p>
          <ul>
            <li>📖 Latest blog posts and teachings</li>
            <li>🎥 New video and audio content</li>
            <li>📝 Exclusive updates and announcements</li>
            <li>🙏 Prayer requests and testimonies</li>
          </ul>
          
          <p>Stay connected with us and grow in your faith journey.</p>
          
          <div style="text-align: center;">
            <a href="https://pillarsministry.co.ke" class="button">Visit Our Website</a>
          </div>
          
          <p>God bless you!</p>
          <p><strong>Pillars Ministry Team</strong></p>
        </div>
        <div class="footer">
          <p>If you didn't subscribe to this newsletter, you can safely ignore this email.</p>
          <p>© ${new Date().getFullYear()} Pillars Ministry. All rights reserved.</p>
        </div>
      </body>
    </html>
  `;

  return await sendEmail(email, subject, html);
}

export async function sendNewTeachingNotification(
  subscribers: string[],
  teaching: {
    title: string;
    description: string;
    speaker: string;
    thumbnail?: string;
  }
): Promise<boolean> {
  if (subscribers.length === 0) {
    console.log('No subscribers to notify');
    return true;
  }

  const subject = `New Teaching: ${teaching.title}`;
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
            border-radius: 8px 8px 0 0;
          }
          .content {
            background: #f9f9f9;
            padding: 30px;
            border-radius: 0 0 8px 8px;
          }
          .teaching-card {
            background: white;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }
          .teaching-image {
            width: 100%;
            height: auto;
            border-radius: 8px;
            margin-bottom: 15px;
          }
          .button {
            display: inline-block;
            background: #667eea;
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            font-size: 12px;
            color: #666;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>📖 New Teaching Available!</h1>
        </div>
        <div class="content">
          <p>Hello,</p>
          
          <p>A new teaching has been posted on Pillars Ministry!</p>
          
          <div class="teaching-card">
            ${teaching.thumbnail ? `<img src="${teaching.thumbnail}" alt="${teaching.title}" class="teaching-image" />` : ''}
            <h2 style="color: #667eea; margin: 0 0 10px 0;">${teaching.title}</h2>
            <p style="color: #666; margin: 5px 0;"><strong>Speaker:</strong> ${teaching.speaker}</p>
            <p style="margin: 15px 0;">${teaching.description}</p>
          </div>
          
          <div style="text-align: center;">
            <a href="https://pillarsministry.co.ke" class="button">Listen Now</a>
          </div>
          
          <p>Blessings,</p>
          <p><strong>Pillars Ministry Team</strong></p>
        </div>
        <div class="footer">
          <p>You're receiving this email because you subscribed to Pillars Ministry newsletter.</p>
          <p>© ${new Date().getFullYear()} Pillars Ministry. All rights reserved.</p>
        </div>
      </body>
    </html>
  `;

  return await sendEmail(subscribers, subject, html);
}

export async function sendNewBlogPostNotification(
  subscribers: string[],
  post: {
    title: string;
    excerpt: string;
    author: string;
    image?: string;
  }
): Promise<boolean> {
  if (subscribers.length === 0) {
    console.log('No subscribers to notify');
    return true;
  }

  const subject = `New Blog Post: ${post.title}`;
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
            color: white;
            padding: 30px;
            text-align: center;
            border-radius: 8px 8px 0 0;
          }
          .content {
            background: #f9f9f9;
            padding: 30px;
            border-radius: 0 0 8px 8px;
          }
          .blog-card {
            background: white;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }
          .blog-image {
            width: 100%;
            height: auto;
            border-radius: 8px;
            margin-bottom: 15px;
          }
          .button {
            display: inline-block;
            background: #10b981;
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            font-size: 12px;
            color: #666;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>✍️ New Blog Post!</h1>
        </div>
        <div class="content">
          <p>Hello,</p>
          
          <p>A new blog post has been published on Pillars Ministry!</p>
          
          <div class="blog-card">
            ${post.image ? `<img src="${post.image}" alt="${post.title}" class="blog-image" />` : ''}
            <h2 style="color: #10b981; margin: 0 0 10px 0;">${post.title}</h2>
            <p style="color: #666; margin: 5px 0;"><strong>Author:</strong> ${post.author}</p>
            <p style="margin: 15px 0;">${post.excerpt}</p>
          </div>
          
          <div style="text-align: center;">
            <a href="https://pillarsministry.co.ke" class="button">Read More</a>
          </div>
          
          <p>Blessings,</p>
          <p><strong>Pillars Ministry Team</strong></p>
        </div>
        <div class="footer">
          <p>You're receiving this email because you subscribed to Pillars Ministry newsletter.</p>
          <p>© ${new Date().getFullYear()} Pillars Ministry. All rights reserved.</p>
        </div>
      </body>
    </html>
  `;

  return await sendEmail(subscribers, subject, html);
}
