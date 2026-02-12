import { Hono } from 'npm:hono';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';
import { 
  verifyAdmin, 
  requireAdmin, 
  AdminRole, 
  createAdmin,
  getAllAdmins,
  getAdminDetails,
  updateAdminDetails,
  deleteAdmin,
  updateAdminRole,
  getAuditLogs,
  createAuditLog,
  initializeDefaultAdmin
} from './admin-auth.tsx';
import { sendWelcomeEmail } from './email-service.tsx';

const app = new Hono();

// CORS and logging middleware
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'apikey'],
}));

app.use('*', logger(console.log));

// Initialize Supabase client
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

// Database and storage configuration
let storageAvailable = false;
let databaseInitialized = false;

// Helper function to initialize the KV store table
async function initializeDatabase() {
  if (databaseInitialized) return true;
  
  try {
    console.log('Checking database table availability...');
    
    const { error: testError } = await supabase.from('kv_store_a5af6191').select('key').limit(1);
    
    if (testError) {
      if (testError.message.includes('does not exist') || testError.message.includes('not found')) {
        console.log('Table does not exist, attempting to create...');
        
        const createTableSQL = `
          CREATE TABLE IF NOT EXISTS public.kv_store_a5af6191 (
            key TEXT NOT NULL PRIMARY KEY,
            value JSONB NOT NULL
          );
          
          ALTER TABLE public.kv_store_a5af6191 ENABLE ROW LEVEL SECURITY;
          
          CREATE POLICY IF NOT EXISTS "Service role can manage kv_store_a5af6191" 
          ON public.kv_store_a5af6191 
          FOR ALL 
          TO service_role 
          USING (true) 
          WITH CHECK (true);
        `;
        
        console.log('Creating table with SQL...');
        console.log('⚠️  TABLE CREATION: The kv_store_a5af6191 table needs to be created in your Supabase database.');
        console.log('Please run the following SQL in your Supabase SQL Editor:');
        console.log(createTableSQL);
        
        console.log('Continuing with fallback data...');
        databaseInitialized = false;
        return false;
      } else {
        console.error('Database error:', testError.message);
        return false;
      }
    } else {
      console.log('✓ Database table is ready');
      databaseInitialized = true;
      return true;
    }
  } catch (error) {
    console.error('Database initialization failed:', error);
    return false;
  }
}

initializeDatabase().then(() => {
  initializeDefaultAdmin().catch(() => {
    console.log('Default admin initialization failed');
  });
}).catch(() => {
  console.log('Database initialization failed, some features may not work');
});

async function checkStorageAvailability() {
  try {
    const { data, error } = await supabase.storage.listBuckets();
    
    if (error) {
      console.log('Storage not available:', error.message);
      storageAvailable = false;
    } else {
      console.log('Storage is available');
      storageAvailable = true;
    }
  } catch (error) {
    console.log('Storage service not accessible:', error.message);
    storageAvailable = false;
  }
}

checkStorageAvailability().catch(() => {
  console.log('Storage check failed, continuing without storage');
});

async function initializeStorageBuckets() {
  if (!storageAvailable) {
    console.log('Storage not available, skipping bucket initialization');
    return false;
  }

  const buckets = [
    'make-a5af6191-teachings', 
    'make-a5af6191-images',
    'make-a5af6191-documents',
    'make-a5af6191-videos',
    'make-a5af6191-audio',
    'make-a5af6191-blog'
  ];
  
  console.log('Starting storage bucket initialization...');
  
  for (const bucketName of buckets) {
    try {
      console.log(`Processing bucket: ${bucketName}`);
      
      const { data: createData, error: createError } = await supabase.storage.createBucket(bucketName, {
        public: false,
        allowedMimeTypes: ['image/*', 'video/*', 'audio/*', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/*']
      });
      
      if (createError) {
        if (createError.message?.includes('already exists') || createError.statusCode === '409') {
          console.log(`✓ Bucket ${bucketName} already exists`);
        } else {
          console.error(`✗ Error creating bucket ${bucketName}:`, {
            message: createError.message,
            status: createError.status,
            statusCode: createError.statusCode
          });
        }
      } else {
        console.log(`✓ Successfully created bucket: ${bucketName}`);
      }
    } catch (error) {
      console.error(`✗ Unexpected error with bucket ${bucketName}:`, error);
    }
  }
  
  console.log('Storage bucket initialization completed');
  return true;
}

async function notifySubscribers(content: any, type: 'teaching' | 'blog') {
  try {
    const subscribers = await kv.getByPrefix('subscription:');
    const activeSubscribers = subscribers.filter(sub => sub.status === 'active');
    
    if (activeSubscribers.length === 0) {
      console.log('No active subscribers to notify');
      return;
    }
    
    console.log(`Notifying ${activeSubscribers.length} subscribers about new ${type}: ${content.title}`);
    
    const { sendNewTeachingNotification, sendNewBlogNotification } = await import('./email-service.tsx');
    
    let emailResult;
    if (type === 'teaching') {
      emailResult = await sendNewTeachingNotification(activeSubscribers, {
        title: content.title,
        description: content.description,
        speaker: content.speaker,
        theme: content.theme || 'General',
        category: content.category || 'Other',
        url: `https://pillarsministry.co.ke/teachings/${content.id}`
      });
    } else if (type === 'blog') {
      emailResult = await sendNewBlogNotification(activeSubscribers, {
        title: content.title,
        excerpt: content.excerpt,
        author: content.author,
        category: content.category || 'Other',
        image: content.image,
        url: `https://pillarsministry.co.ke/blog/${content.id}`
      });
    }
    
    if (emailResult) {
      console.log(`Email notification: ${emailResult.successCount} sent, ${emailResult.failCount} failed out of ${activeSubscribers.length} subscribers`);
    }
    
    for (const subscriber of activeSubscribers) {
      const notification = {
        id: `${Date.now()}-${subscriber.id}`,
        subscriberId: subscriber.id,
        subscriberEmail: subscriber.email,
        contentType: type,
        contentId: content.id,
        contentTitle: content.title,
        contentUrl: type === 'teaching' ? `/teachings/${content.id}` : `/blog/${content.id}`,
        timestamp: new Date().toISOString(),
        status: 'pending',
        emailSubject: `New ${type === 'teaching' ? 'Teaching' : 'Blog Post'}: ${content.title}`,
        emailContent: generateEmailContent(content, type)
      };
      
      await kv.set(`notification:${notification.id}`, notification);
    }
    
    console.log(`✓ Queued notifications for ${activeSubscribers.length} subscribers`);
  } catch (error) {
    console.error('Error in notifySubscribers:', error);
    throw error;
  }
}

function generateEmailContent(content: any, type: 'teaching' | 'blog'): string {
  if (type === 'teaching') {
    return `
Dear Friend,

We're excited to share a new teaching with you from Pillars Ministry!

Title: ${content.title}
Speaker: ${content.speaker || 'Pillars Ministry Team'}
Category: ${content.category}
Date: ${content.date}

Description: ${content.description}

Available formats: ${content.formats?.hasVideo ? 'Video ' : ''}${content.formats?.hasAudio ? 'Audio ' : ''}${content.formats?.hasPdf ? 'PDF' : ''}

Visit our website to access this teaching and explore our full library of resources.

Blessings,
Pillars Ministry Team

---
To unsubscribe from these notifications, please contact us.
    `;
  } else {
    return `
Dear Friend,

We have a new blog post for you from Pillars Ministry!

Title: ${content.title}
Author: ${content.author || 'Pillars Ministry Team'}
Category: ${content.category}
Date: ${content.date}

${content.excerpt || content.description || ''}

Visit our website to read the full post and stay updated with our latest news and insights.

Blessings,
Pillars Ministry Team

---
To unsubscribe from these notifications, please contact us.
    `;
  }
}

async function logAdminAction(
  adminId: string,
  adminEmail: string,
  action: string,
  targetType: string,
  targetId: string,
  details?: any
): Promise<void> {
  try {
    const auditLog: any = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      adminId,
      adminEmail,
      action,
      targetType,
      targetId,
      timestamp: new Date().toISOString(),
      details
    };
    
    await kv.set(`audit_log:${auditLog.id}`, auditLog);
    console.log(`📝 Admin action logged: ${action} on ${targetType}:${targetId} by ${adminEmail}`);
  } catch (error) {
    console.error('Error logging admin action:', error);
  }
}

app.get('/make-server-a5af6191/teachings/featured', async (c) => {
  try {
    const dbReady = await initializeDatabase();
    
    let featuredTeachings = [];
    
    if (dbReady) {
      try {
        const allTeachings = await kv.getByPrefix('teaching:');
        featuredTeachings = allTeachings.filter(teaching => teaching.featured === true);
        console.log(`Found ${featuredTeachings.length} featured teachings out of ${allTeachings.length} total teachings`);
      } catch (error) {
        console.log('Error accessing KV store, using fallback data:', error.message);
        featuredTeachings = [];
      }
    }
    
    if (featuredTeachings.length === 0) {
      console.log('No featured teachings found in database');
    }
    
    featuredTeachings.sort((a, b) => new Date(b.date || '').getTime() - new Date(a.date || '').getTime());
    
    return c.json(featuredTeachings);
  } catch (error) {
    console.error('Error fetching featured teachings:', error);
    return c.json({ error: 'Failed to fetch featured teachings' }, 500);
  }
});

app.get('/make-server-a5af6191/categories/teachings', async (c) => {
  try {
    let categories = await kv.getByPrefix('category:teaching:');
    
    if (categories.length === 0) {
      const defaultCategories = ['Marriage', 'Wisdom', 'Foundation'];
      
      for (const category of defaultCategories) {
        await kv.set(`category:teaching:${category.toLowerCase()}`, {
          name: category,
          type: 'teaching',
          createdAt: new Date().toISOString()
        });
      }
      
      categories = defaultCategories.map(name => ({ name }));
    }
    
    return c.json(categories.map(cat => cat.name));
  } catch (error) {
    console.error('Error fetching teaching categories:', error);
    return c.json(['Marriage', 'Wisdom', 'Foundation']);
  }
});

app.get('/make-server-a5af6191/categories/blog', async (c) => {
  try {
    let categories = await kv.getByPrefix('category:blog:');
    
    if (categories.length === 0) {
      const defaultCategories = ['Events', 'Teaching', 'Community', 'Youth', 'Missions'];
      
      for (const category of defaultCategories) {
        await kv.set(`category:blog:${category.toLowerCase()}`, {
          name: category,
          type: 'blog',
          createdAt: new Date().toISOString()
        });
      }
      
      categories = defaultCategories.map(name => ({ name }));
    }
    
    return c.json(categories.map(cat => cat.name));
  } catch (error) {
    console.error('Error fetching blog categories:', error);
    return c.json(['Events', 'Teaching', 'Community', 'Youth', 'Missions']);
  }
});

app.put('/make-server-a5af6191/categories/teachings', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const { categories } = await c.req.json();
    
    if (!Array.isArray(categories) || categories.length === 0) {
      return c.json({ error: 'Categories must be a non-empty array' }, 400);
    }
    
    const existingCategories = await kv.getByPrefix('category:teaching:');
    for (const cat of existingCategories) {
      await kv.del(`category:teaching:${cat.name.toLowerCase()}`);
    }
    
    for (const category of categories) {
      await kv.set(`category:teaching:${category.toLowerCase()}`, {
        name: category,
        type: 'teaching',
        createdAt: new Date().toISOString()
      });
    }
    
    await createAuditLog(admin, 'update_categories', 'settings', 'teaching_categories', {
      categories: categories
    });
    
    console.log(`Teaching categories updated by ${admin.email}: ${categories.join(', ')}`);
    
    return c.json({ success: true, categories });
  } catch (error) {
    console.error('Error updating teaching categories:', error);
    return c.json({ error: 'Failed to update teaching categories' }, 500);
  }
});

app.put('/make-server-a5af6191/categories/blog', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const { categories } = await c.req.json();
    
    if (!Array.isArray(categories) || categories.length === 0) {
      return c.json({ error: 'Categories must be a non-empty array' }, 400);
    }
    
    const existingCategories = await kv.getByPrefix('category:blog:');
    for (const cat of existingCategories) {
      await kv.del(`category:blog:${cat.name.toLowerCase()}`);
    }
    
    for (const category of categories) {
      await kv.set(`category:blog:${category.toLowerCase()}`, {
        name: category,
        type: 'blog',
        createdAt: new Date().toISOString()
      });
    }
    
    await createAuditLog(admin, 'update_categories', 'settings', 'blog_categories', {
      categories: categories
    });
    
    console.log(`Blog categories updated by ${admin.email}: ${categories.join(', ')}`);
    
    return c.json({ success: true, categories });
  } catch (error) {
    console.error('Error updating blog categories:', error);
    return c.json({ error: 'Failed to update blog categories' }, 500);
  }
});

app.post('/make-server-a5af6191/categories', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const { name, type } = await c.req.json();
    
    if (!name || !type) {
      return c.json({ error: 'Name and type are required' }, 400);
    }
    
    const categoryData = {
      name,
      type,
      createdAt: new Date().toISOString()
    };
    
    await kv.set(`category:${type}:${name.toLowerCase()}`, categoryData);
    
    return c.json({ success: true, category: categoryData });
  } catch (error) {
    console.error('Error creating category:', error);
    return c.json({ error: 'Failed to create category' }, 500);
  }
});

app.get('/make-server-a5af6191/teachings', async (c) => {
  try {
    const dbReady = await initializeDatabase();
    
    const category = c.req.query('category');
    const theme = c.req.query('theme');
    const search = c.req.query('search');
    const type = c.req.query('type');
    
    let teachings = [];
    
    if (dbReady) {
      try {
        teachings = await kv.getByPrefix('teaching:');
      } catch (error) {
        console.log('Error accessing teachings, returning empty array:', error.message);
        teachings = [];
      }
    }
    
    if (theme && theme !== 'all') {
      teachings = teachings.filter(t => t.theme?.toLowerCase() === theme.toLowerCase());
    }
    
    if (category && category !== 'all') {
      teachings = teachings.filter(t => t.category?.toLowerCase() === category.toLowerCase());
    }
    
    if (type && type !== 'all') {
      teachings = teachings.filter(t => t.type === type);
    }
    
    if (search) {
      const searchLower = search.toLowerCase();
      teachings = teachings.filter(t => 
        t.title?.toLowerCase().includes(searchLower) ||
        t.description?.toLowerCase().includes(searchLower) ||
        t.speaker?.toLowerCase().includes(searchLower) ||
        t.theme?.toLowerCase().includes(searchLower)
      );
    }
    
    teachings.sort((a, b) => new Date(b.date || '').getTime() - new Date(a.date || '').getTime());
    
    return c.json(teachings);
  } catch (error) {
    console.error('Error fetching teachings:', error);
    return c.json({ error: 'Failed to fetch teachings' }, 500);
  }
});

app.get('/make-server-a5af6191/teachings/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const teaching = await kv.get(`teaching:${id}`);
    
    if (!teaching) {
      return c.json({ error: 'Teaching not found' }, 404);
    }
    
    return c.json(teaching);
  } catch (error) {
    console.error('Error fetching teaching:', error);
    return c.json({ error: 'Failed to fetch teaching' }, 500);
  }
});

app.post('/make-server-a5af6191/teachings/:id/view', async (c) => {
  try {
    const id = c.req.param('id');
    const teaching = await kv.get(`teaching:${id}`);
    
    if (teaching) {
      teaching.views = (teaching.views || 0) + 1;
      await kv.set(`teaching:${id}`, teaching);
      return c.json({ success: true, views: teaching.views });
    }
    
    return c.json({ error: 'Teaching not found' }, 404);
  } catch (error) {
    console.error('Error tracking view:', error);
    return c.json({ error: 'Failed to track view' }, 500);
  }
});

app.post('/make-server-a5af6191/teachings/:id/download', async (c) => {
  try {
    const id = c.req.param('id');
    const teaching = await kv.get(`teaching:${id}`);
    
    if (teaching) {
      teaching.downloads = (teaching.downloads || 0) + 1;
      await kv.set(`teaching:${id}`, teaching);
      
      const downloadEvent = {
        teachingId: id,
        teachingTitle: teaching.title,
        timestamp: new Date().toISOString(),
        ip: c.req.header('x-forwarded-for') || 'unknown'
      };
      
      await kv.set(`download:${Date.now()}:${id}`, downloadEvent);
      
      return c.json({ success: true, downloads: teaching.downloads });
    }
    
    return c.json({ error: 'Teaching not found' }, 404);
  } catch (error) {
    console.error('Error tracking download:', error);
    return c.json({ error: 'Failed to track download' }, 500);
  }
});

app.get('/make-server-a5af6191/blog', async (c) => {
  try {
    const dbReady = await initializeDatabase();
    
    let posts = [];
    
    if (dbReady) {
      try {
        posts = await kv.getByPrefix('blog:');
      } catch (error) {
        console.log('Error accessing blog posts, using fallback data:', error.message);
        posts = [];
      }
    }
    
    if (posts.length === 0) {
      console.log('No blog posts found in database');
    }
    
    posts.sort((a, b) => new Date(b.date || '').getTime() - new Date(a.date || '').getTime());
    
    return c.json(posts);
  } catch (error) {
    console.error('Error fetching blog posts:', error);
    return c.json({ error: 'Failed to fetch blog posts' }, 500);
  }
});

app.get('/make-server-a5af6191/blog/published', async (c) => {
  try {
    const dbReady = await initializeDatabase();
    
    let posts = [];
    
    if (dbReady) {
      try {
        posts = await kv.getByPrefix('blog:');
      } catch (error) {
        console.log('Error accessing published blog posts, returning empty array:', error.message);
        posts = [];
      }
    }
    
    const publishedPosts = posts.filter(post => post.status === 'published');
    
    console.log(`GET /blog/published: Found ${posts.length} total blog posts, ${publishedPosts.length} published`);
    
    publishedPosts.sort((a, b) => new Date(b.date || '').getTime() - new Date(a.date || '').getTime());
    
    return c.json(publishedPosts);
  } catch (error) {
    console.error('Error fetching published blog posts:', error);
    return c.json({ error: 'Failed to fetch blog posts' }, 500);
  }
});

app.get('/make-server-a5af6191/blog/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const post = await kv.get(`blog:${id}`);
    
    if (!post) {
      return c.json({ error: 'Blog post not found' }, 404);
    }
    
    return c.json(post);
  } catch (error) {
    console.error('Error fetching blog post:', error);
    return c.json({ error: 'Failed to fetch blog post' }, 500);
  }
});

app.post('/make-server-a5af6191/blog/:id/view', async (c) => {
  try {
    const id = c.req.param('id');
    const post = await kv.get(`blog:${id}`);
    
    if (post) {
      post.views = (post.views || 0) + 1;
      await kv.set(`blog:${id}`, post);
      
      return c.json({ success: true, views: post.views });
    }
    
    return c.json({ error: 'Blog post not found' }, 404);
  } catch (error) {
    console.error('Error tracking blog view:', error);
    return c.json({ error: 'Failed to track view' }, 500);
  }
});

app.post('/make-server-a5af6191/blog/:id/download', async (c) => {
  try {
    const id = c.req.param('id');
    const { attachmentName } = await c.req.json();
    
    const post = await kv.get(`blog:${id}`);
    
    if (post) {
      const downloadEvent = {
        blogId: id,
        blogTitle: post.title,
        attachmentName,
        timestamp: new Date().toISOString(),
        ip: c.req.header('x-forwarded-for') || 'unknown'
      };
      
      await kv.set(`blog-download:${Date.now()}:${id}`, downloadEvent);
      
      return c.json({ success: true });
    }
    
    return c.json({ error: 'Blog post not found' }, 404);
  } catch (error) {
    console.error('Error tracking blog download:', error);
    return c.json({ error: 'Failed to track download' }, 500);
  }
});

app.post('/make-server-a5af6191/contact', async (c) => {
  try {
    const formData = await c.req.json();
    const { name, email, phone, subject, message, type = 'general' } = formData;
    
    if (!name || !email || !message) {
      return c.json({ error: 'Name, email, and message are required' }, 400);
    }
    
    const submission = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name,
      email,
      phone: phone || '',
      subject: subject || 'Contact Form Submission',
      message,
      type,
      timestamp: new Date().toISOString(),
      status: 'new',
      attended: false
    };
    
    await kv.set(`contact:${submission.id}`, submission);
    
    console.log(`New contact submission from ${name} (${email}): ${subject}`);
    
    try {
      const { sendContactNotification } = await import('./email-service.tsx');
      await sendContactNotification({
        name,
        email,
        phone: phone || '',
        subject: subject || 'Contact Form Submission',
        message,
        type
      });
      console.log(`Contact notification email sent to admin`);
    } catch (emailError) {
      console.error('Error sending contact notification email:', emailError);
    }
    
    return c.json({ success: true, message: 'Message sent successfully!' });
  } catch (error) {
    console.error('Error submitting contact form:', error);
    return c.json({ error: 'Failed to submit message' }, 500);
  }
});

app.get('/make-server-a5af6191/admin/contacts', async (c) => {
  try {
    console.log('📥 GET /admin/contacts - Request received');
    
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    console.log('🔐 Access token received:', accessToken ? 'Yes' : 'No');
    if (!accessToken) {
      console.log('❌ No access token provided');
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      console.log('👤 Verifying admin...');
      admin = await requireAdmin(accessToken, AdminRole.MODERATOR);
      console.log('✅ Admin verified:', admin.email, admin.role);
    } catch (authError) {
      console.error('❌ Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    console.log('📋 Fetching contacts from KV store...');
    const contacts = await kv.getByPrefix('contact:');
    console.log(`📊 Found ${contacts.length} contacts`);
    
    const sortedContacts = contacts.sort((a, b) => 
      new Date(b.timestamp || '').getTime() - new Date(a.timestamp || '').getTime()
    );
    
    console.log('✅ Sending contacts to client');
    return c.json(sortedContacts);
  } catch (error) {
    console.error('Error fetching contacts:', error);
    return c.json({ error: 'Failed to fetch contacts' }, 500);
  }
});

app.patch('/make-server-a5af6191/admin/contacts/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.MODERATOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const contactId = c.req.param('id');
    const { attended } = await c.req.json();
    
    const contact = await kv.get(`contact:${contactId}`);
    
    if (!contact) {
      return c.json({ error: 'Contact not found' }, 404);
    }
    
    const updatedContact = {
      ...contact,
      attended: attended,
      attendedBy: admin.email,
      attendedAt: attended ? new Date().toISOString() : null
    };
    
    await kv.set(`contact:${contactId}`, updatedContact);
    
    await createAuditLog({
      action: attended ? 'CONTACT_MARKED_ATTENDED' : 'CONTACT_MARKED_UNATTENDED',
      adminEmail: admin.email,
      details: `Contact from ${contact.name} (${contact.email})`,
      metadata: { contactId, type: contact.type }
    });
    
    return c.json({ success: true, contact: updatedContact });
  } catch (error) {
    console.error('Error updating contact status:', error);
    return c.json({ error: 'Failed to update contact status' }, 500);
  }
});

app.delete('/make-server-a5af6191/admin/contacts/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const contactId = c.req.param('id');
    
    const contact = await kv.get(`contact:${contactId}`);
    
    if (!contact) {
      return c.json({ error: 'Contact not found' }, 404);
    }
    
    if (!contact.attended) {
      return c.json({ error: 'Only attended contacts can be deleted' }, 400);
    }
    
    await kv.del(`contact:${contactId}`);
    
    await createAuditLog({
      action: 'CONTACT_DELETED',
      adminEmail: admin.email,
      details: `Deleted contact from ${contact.name} (${contact.email})`,
      metadata: { contactId, type: contact.type }
    });
    
    return c.json({ success: true, message: 'Contact deleted successfully' });
  } catch (error) {
    console.error('Error deleting contact:', error);
    return c.json({ error: 'Failed to delete contact' }, 500);
  }
});

app.post('/make-server-a5af6191/subscribe', async (c) => {
  try {
    const { email, name = '' } = await c.req.json();
    
    if (!email || !email.includes('@')) {
      return c.json({ error: 'Valid email address is required' }, 400);
    }
    
    const existing = await kv.getByPrefix('subscription:');
    const existingSubscriber = existing.find(sub => sub.email === email);
    
    if (existingSubscriber && existingSubscriber.status === 'active') {
      return c.json({ error: 'Email already subscribed' }, 400);
    }
    
    if (existingSubscriber && existingSubscriber.status === 'unsubscribed') {
      const reactivatedSubscription = {
        ...existingSubscriber,
        status: 'active',
        resubscribedAt: new Date().toISOString(),
        resubscribedBy: 'user',
        name: name || existingSubscriber.name
      };
      
      await kv.set(`subscription:${existingSubscriber.id}`, reactivatedSubscription);
      
      console.log(`Subscription reactivated: ${email}`);
      
      try {
        const emailSent = await sendWelcomeEmail(email, name || existingSubscriber.name);
        if (emailSent) {
          console.log(`Welcome back email sent successfully to: ${email}`);
        } else {
          console.error(`Failed to send welcome back email to: ${email}`);
        }
      } catch (emailError) {
        console.error('Error sending welcome back email:', emailError);
      }
      
      return c.json({ success: true, message: 'Welcome back! You have been resubscribed successfully.' });
    }
    
    const subscription = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      email,
      name,
      timestamp: new Date().toISOString(),
      status: 'active'
    };
    
    await kv.set(`subscription:${subscription.id}`, subscription);
    
    console.log(`New subscription: ${email}`);
    
    try {
      const emailSent = await sendWelcomeEmail(email, name);
      if (emailSent) {
        console.log(`Welcome email sent successfully to: ${email}`);
      } else {
        console.error(`Failed to send welcome email to: ${email}`);
      }
    } catch (emailError) {
      console.error('Error sending welcome email:', emailError);
    }
    
    return c.json({ success: true, message: 'Successfully subscribed! Check your email for confirmation.' });
  } catch (error) {
    console.error('Error submitting subscription:', error);
    return c.json({ error: 'Failed to subscribe' }, 500);
  }
});

app.get('/make-server-a5af6191/unsubscribe', async (c) => {
  try {
    const token = c.req.query('token');
    
    if (!token) {
      return c.json({ error: 'Unsubscribe token is required' }, 400);
    }
    
    const { verifyUnsubscribeToken } = await import('./email-service.tsx');
    
    const decoded = verifyUnsubscribeToken(token);
    
    if (!decoded) {
      return c.json({ error: 'Invalid or expired unsubscribe token' }, 400);
    }
    
    const { id, email } = decoded;
    
    const subscriber = await kv.get(`subscription:${id}`);
    
    if (!subscriber) {
      return c.json({ error: 'Subscription not found' }, 404);
    }
    
    if (subscriber.email !== email) {
      return c.json({ error: 'Invalid unsubscribe token' }, 400);
    }
    
    if (subscriber.status === 'unsubscribed') {
      return c.json({ 
        success: true, 
        message: 'You are already unsubscribed',
        alreadyUnsubscribed: true
      });
    }
    
    const updatedSubscriber = {
      ...subscriber,
      status: 'unsubscribed',
      unsubscribedAt: new Date().toISOString(),
      unsubscribedBy: 'user'
    };
    
    await kv.set(`subscription:${id}`, updatedSubscriber);
    
    console.log(`Subscriber ${email} successfully unsubscribed via token`);
    
    return c.json({ 
      success: true, 
      message: 'You have been successfully unsubscribed from our mailing list.' 
    });
  } catch (error) {
    console.error('Error processing unsubscribe request:', error);
    return c.json({ error: 'Failed to unsubscribe' }, 500);
  }
});

app.get('/make-server-a5af6191/subscribers', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.MODERATOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const subscribers = await kv.getByPrefix('subscription:');
    
    const sortedSubscribers = subscribers.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    
    console.log(`Admin ${admin.email} retrieved ${subscribers.length} subscribers`);
    
    return c.json({ 
      success: true, 
      subscribers: sortedSubscribers,
      count: subscribers.length
    });
  } catch (error) {
    console.error('Error retrieving subscribers:', error);
    return c.json({ error: 'Failed to retrieve subscribers' }, 500);
  }
});

app.put('/make-server-a5af6191/subscribers/:id/unsubscribe', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.MODERATOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const id = c.req.param('id');
    const subscriber = await kv.get(`subscription:${id}`);
    
    if (!subscriber) {
      return c.json({ error: 'Subscriber not found' }, 404);
    }
    
    const updatedSubscriber = {
      ...subscriber,
      status: 'unsubscribed',
      unsubscribedAt: new Date().toISOString(),
      unsubscribedBy: admin.email
    };
    
    await kv.set(`subscription:${id}`, updatedSubscriber);
    
    console.log(`Subscriber ${subscriber.email} unsubscribed by admin ${admin.email}`);
    
    return c.json({ success: true, subscriber: updatedSubscriber });
  } catch (error) {
    console.error('Error unsubscribing subscriber:', error);
    return c.json({ error: 'Failed to unsubscribe' }, 500);
  }
});

app.put('/make-server-a5af6191/subscribers/:id/resubscribe', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.MODERATOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const id = c.req.param('id');
    const subscriber = await kv.get(`subscription:${id}`);
    
    if (!subscriber) {
      return c.json({ error: 'Subscriber not found' }, 404);
    }
    
    const updatedSubscriber = {
      ...subscriber,
      status: 'active',
      resubscribedAt: new Date().toISOString(),
      resubscribedBy: admin.email
    };
    
    await kv.set(`subscription:${id}`, updatedSubscriber);
    
    console.log(`Subscriber ${subscriber.email} resubscribed by admin ${admin.email}`);
    
    return c.json({ success: true, subscriber: updatedSubscriber });
  } catch (error) {
    console.error('Error resubscribing subscriber:', error);
    return c.json({ error: 'Failed to resubscribe' }, 500);
  }
});

app.delete('/make-server-a5af6191/subscribers/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const id = c.req.param('id');
    const subscriber = await kv.get(`subscription:${id}`);
    
    if (!subscriber) {
      return c.json({ error: 'Subscriber not found' }, 404);
    }
    
    await kv.del(`subscription:${id}`);
    
    console.log(`Subscriber ${subscriber.email} deleted by admin ${admin.email}`);
    
    return c.json({ success: true, message: 'Subscriber deleted successfully' });
  } catch (error) {
    console.error('Error deleting subscriber:', error);
    return c.json({ error: 'Failed to delete subscriber' }, 500);
  }
});

app.get('/make-server-a5af6191/faq', async (c) => {
  try {
    const dbReady = await initializeDatabase();
    
    let faqs = [];
    
    if (dbReady) {
      try {
        faqs = await kv.getByPrefix('faq:');
      } catch (error) {
        console.log('Error accessing FAQ data, using fallback data:', error.message);
        faqs = [];
      }
    }
    
    if (faqs.length === 0) {
      console.log('No FAQs found in database');
    }
    
    faqs.sort((a, b) => (a.order || 0) - (b.order || 0));
    
    return c.json(faqs);
  } catch (error) {
    console.error('Error fetching FAQ:', error);
    return c.json({ error: 'Failed to fetch FAQ' }, 500);
  }
});

app.get('/make-server-a5af6191/latest', async (c) => {
  try {
    const dbReady = await initializeDatabase();
    
    let teachings = [];
    let blogPosts = [];
    
    if (dbReady) {
      try {
        teachings = await kv.getByPrefix('teaching:');
        blogPosts = await kv.getByPrefix('blog:');
      } catch (error) {
        console.log('Error accessing latest content, returning empty arrays:', error.message);
        teachings = [];
        blogPosts = [];
      }
    }
    
    teachings.sort((a, b) => new Date(b.date || '').getTime() - new Date(a.date || '').getTime());
    blogPosts.sort((a, b) => new Date(b.date || '').getTime() - new Date(a.date || '').getTime());
    
    const latestContent = {
      latestTeaching: teachings[0] || null,
      latestBlog: blogPosts[0] || null,
      recentTeachings: teachings.slice(1, 5),
      recentBlogs: blogPosts.slice(1, 5)
    };
    
    return c.json(latestContent);
  } catch (error) {
    console.error('Error fetching latest content:', error);
    return c.json({
      latestTeaching: null,
      latestBlog: null,
      recentTeachings: [],
      recentBlogs: []
    });
  }
});

app.get('/make-server-a5af6191/hero-content', async (c) => {
  try {
    const dbReady = await initializeDatabase();
    
    let teachings = [];
    let blogPosts = [];
    let subscriptions = [];
    
    if (dbReady) {
      try {
        teachings = await kv.getByPrefix('teaching:');
        blogPosts = await kv.getByPrefix('blog:');
        subscriptions = await kv.getByPrefix('subscription:');
      } catch (error) {
        console.log('Error accessing hero content, using fallback data:', error.message);
        teachings = [];
        blogPosts = [];
        subscriptions = [];
      }
    }
    
    const validTeachings = teachings.filter(t => {
      return t.title && t.description && t.speaker && t.theme && t.category && t.date && !isNaN(new Date(t.date).getTime());
    });
    
    let featuredVideo = null;
    if (dbReady) {
      try {
        featuredVideo = await kv.get('settings:hero:featured-video') || null;
      } catch (error) {
        console.log('Could not retrieve featured video setting:', error.message);
        featuredVideo = null;
      }
    }
    
    const totalDownloads = validTeachings.reduce((sum, t) => sum + (t.downloads || 0), 0);
    const totalViews = validTeachings.reduce((sum, t) => sum + (t.views || 0), 0);
    
    const latestTeaching = validTeachings
      .sort((a, b) => new Date(b.date || '').getTime() - new Date(a.date || '').getTime())[0] || null;
    
    const heroContent = {
      featuredVideo,
      latestTeaching: latestTeaching ? {
        id: latestTeaching.id,
        title: latestTeaching.title,
        speaker: latestTeaching.speaker
      } : null,
      stats: {
        totalTeachings: validTeachings.length,
        totalDownloads,
        totalSubscribers: subscriptions.length
      }
    };
    
    return c.json(heroContent);
  } catch (error) {
    console.error('Error fetching hero content:', error);
    return c.json({
      featuredVideo: null,
      latestTeaching: null,
      stats: {
        totalTeachings: 0,
        totalDownloads: 0,
        totalSubscribers: 0
      }
    });
  }
});

app.get('/make-server-a5af6191/stats', async (c) => {
  try {
    const dbReady = await initializeDatabase();
    
    let teachings = [];
    let blogPosts = [];
    let subscriptions = [];
    
    if (dbReady) {
      try {
        teachings = await kv.getByPrefix('teaching:');
        blogPosts = await kv.getByPrefix('blog:');
        subscriptions = await kv.getByPrefix('subscription:');
      } catch (error) {
        console.log('Error accessing stats data, returning zero stats:', error.message);
        teachings = [];
        blogPosts = [];
        subscriptions = [];
      }
    }
    
    const validTeachings = teachings.filter(t => {
      return t.title && t.description && t.speaker && t.theme && t.category && t.date && !isNaN(new Date(t.date).getTime());
    });
    
    const totalDownloads = validTeachings.reduce((sum, t) => sum + (t.downloads || 0), 0);
    const totalViews = validTeachings.reduce((sum, t) => sum + (t.views || 0), 0);
    
    const stats = {
      totalTeachings: validTeachings.length,
      totalDownloads,
      totalViews,
      totalSubscribers: subscriptions.length
    };
    
    return c.json(stats);
  } catch (error) {
    console.error('Error fetching stats:', error);
    return c.json({
      totalTeachings: 0,
      totalDownloads: 0,
      totalViews: 0,
      totalSubscribers: 0
    });
  }
});

app.get('/make-server-a5af6191/admin/stats', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ 
        error: 'Admin access required',
        message: 'Please log in to access admin statistics',
        code: 'NO_TOKEN'
      }, 401);
    }
    
    try {
      await requireAdmin(accessToken, AdminRole.MODERATOR);
    } catch (authError) {
      console.error('Admin authentication failed for stats:', authError);
      return c.json({ 
        error: 'Admin access required',
        message: 'Your admin account is not set up. Please complete First Time Setup.',
        code: 'NOT_ADMIN',
        helpText: 'Click "First Time Setup" on the login page to create your admin account'
      }, 401);
    }
    
    const dbReady = await initializeDatabase();
    
    let teachings = [];
    let blogPosts = [];
    let contacts = [];
    let subscriptions = [];
    let downloads = [];
    
    if (dbReady) {
      try {
        teachings = await kv.getByPrefix('teaching:');
        blogPosts = await kv.getByPrefix('blog:');
        contacts = await kv.getByPrefix('contact:');
        subscriptions = await kv.getByPrefix('subscription:');
        downloads = await kv.getByPrefix('download:');
      } catch (error) {
        console.log('Error accessing admin stats data:', error.message);
      }
    }
    
    const totalDownloads = teachings.reduce((sum, t) => sum + (t.downloads || 0), 0);
    const totalViews = teachings.reduce((sum, t) => sum + (t.views || 0), 0);
    
    const mostDownloaded = teachings.length > 0 
      ? teachings.reduce((max, t) => (t.downloads || 0) > (max.downloads || 0) ? t : max, teachings[0])
      : null;
    
    // Calculate recent downloads (last 24 hours)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentDownloads = downloads.filter(d => {
      if (!d.timestamp) return false;
      const downloadDate = new Date(d.timestamp);
      return downloadDate >= oneDayAgo;
    }).length;
    
    // Calculate new subscribers (last 24 hours)
    const newSubscribers = subscriptions.filter(sub => {
      if (!sub.timestamp) return false;
      const subDate = new Date(sub.timestamp);
      return subDate >= oneDayAgo && sub.status === 'active';
    }).length;
    
    const unattendedContacts = contacts.filter(c => !c.attended);
    
    const sortedContacts = unattendedContacts.sort((a, b) => 
      new Date(b.timestamp || '').getTime() - new Date(a.timestamp || '').getTime()
    );
    
    const stats = {
      teachings: teachings.length,
      blogPosts: blogPosts.length,
      contacts: unattendedContacts.length,
      subscriptions: subscriptions.length,
      totalDownloads,
      totalViews,
      mostDownloadedTitle: mostDownloaded?.title || 'No teachings yet',
      mostDownloadedCount: mostDownloaded?.downloads || 0,
      recentDownloads,
      newSubscribers,
      recentContacts: sortedContacts.slice(0, 3).map(contact => ({
        id: contact.id,
        name: contact.name,
        email: contact.email,
        type: contact.type || 'general',
        timestamp: contact.timestamp,
        status: contact.status || 'new',
        attended: contact.attended || false
      }))
    };
    
    return c.json(stats);
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return c.json({ error: 'Failed to fetch stats' }, 500);
  }
});

app.get('/make-server-a5af6191/admin/analytics', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    try {
      await requireAdmin(accessToken, AdminRole.MODERATOR);
    } catch (authError) {
      console.error('Admin authentication failed for analytics:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const dbReady = await initializeDatabase();
    
    let teachings = [];
    let blogPosts = [];
    let subscriptions = [];
    
    if (dbReady) {
      try {
        teachings = await kv.getByPrefix('teaching:');
        blogPosts = await kv.getByPrefix('blog:');
        subscriptions = await kv.getByPrefix('subscription:');
      } catch (error) {
        console.log('Error accessing analytics data:', error.message);
      }
    }
    
    const totalDownloads = teachings.reduce((sum, t) => sum + (t.downloads || 0), 0);
    const totalViews = teachings.reduce((sum, t) => sum + (t.views || 0), 0);
    
    const engagementRate = totalViews > 0 ? ((totalDownloads / totalViews) * 100).toFixed(1) : 0;
    const downloadRate = totalViews > 0 ? ((totalDownloads / totalViews) * 100).toFixed(1) : 0;
    
    const allContent = [
      ...teachings.map(t => ({ ...t, type: 'teaching' })),
      ...blogPosts.map(b => ({ ...b, type: 'blog' }))
    ];
    
    const popularContent = allContent
      .sort((a, b) => (b.views || 0) - (a.views || 0))
      .slice(0, 5)
      .map(content => ({
        id: content.id,
        title: content.title,
        views: content.views || 0,
        downloads: content.downloads || 0,
        type: content.type
      }));
    
    const recentActivity = [
      {
        id: '1',
        action: 'view',
        content: teachings[0]?.title || 'Latest Teaching',
        timestamp: new Date(Date.now() - 300000).toISOString(),
        type: 'teaching'
      },
      {
        id: '2',
        action: 'download',
        content: teachings[0]?.title || 'Latest Teaching',
        timestamp: new Date(Date.now() - 600000).toISOString(),
        type: 'teaching'
      },
      {
        id: '3',
        action: 'subscribe',
        content: 'Newsletter Subscription',
        timestamp: new Date(Date.now() - 900000).toISOString(),
        type: 'subscription'
      }
    ];
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const thisWeek = new Date();
    thisWeek.setDate(thisWeek.getDate() - 7);
    
    const thisMonth = new Date();
    thisMonth.setMonth(thisMonth.getMonth() - 1);
    
    const analytics = {
      totalViews,
      totalDownloads,
      totalTeachings: teachings.length,
      totalBlogPosts: blogPosts.length,
      totalSubscribers: subscriptions.length,
      engagementRate: parseFloat(engagementRate as string),
      downloadRate: parseFloat(downloadRate as string),
      popularContent,
      recentActivity,
      timeStats: {
        today: { views: Math.floor(totalViews * 0.05), downloads: Math.floor(totalDownloads * 0.05) },
        thisWeek: { views: Math.floor(totalViews * 0.2), downloads: Math.floor(totalDownloads * 0.2) },
        thisMonth: { views: Math.floor(totalViews * 0.5), downloads: Math.floor(totalDownloads * 0.5) }
      }
    };
    
    return c.json(analytics);
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return c.json({ error: 'Failed to fetch analytics' }, 500);
  }
});

app.get('/make-server-a5af6191/admin/download-tracking', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.MODERATOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const teachings = await kv.getByPrefix('teaching:');
    const downloads = await kv.getByPrefix('download:');
    
    const downloadStats = teachings.map(teaching => {
      const teachingDownloads = downloads.filter(d => d.teachingId === teaching.id);
      
      let totalDownloads = 0;
      let formatDownloads = {
        pdf: 0,
        audio: 0,
        video: 0
      };
      
      if (teaching.formats?.pdf) {
        totalDownloads += teaching.formats.pdf.downloads || 0;
        formatDownloads.pdf = teaching.formats.pdf.downloads || 0;
      }
      if (teaching.formats?.audio) {
        totalDownloads += teaching.formats.audio.downloads || 0;
        formatDownloads.audio = teaching.formats.audio.downloads || 0;
      }
      if (teaching.formats?.video) {
        totalDownloads += teaching.formats.video.downloads || 0;
        formatDownloads.video = teaching.formats.video.downloads || 0;
      }
      
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const recentDownloads = teachingDownloads.filter(d => 
        new Date(d.timestamp) >= sevenDaysAgo
      ).length;
      
      return {
        id: teaching.id,
        title: teaching.title,
        speaker: teaching.speaker,
        category: teaching.category,
        theme: teaching.theme,
        date: teaching.date,
        thumbnail: teaching.thumbnail,
        totalDownloads,
        views: teaching.views || 0,
        formatDownloads,
        recentDownloads,
        downloadRate: teaching.views ? ((totalDownloads / teaching.views) * 100).toFixed(1) : '0'
      };
    });
    
    downloadStats.sort((a, b) => b.totalDownloads - a.totalDownloads);
    
    const overallStats = {
      totalTeachings: teachings.length,
      totalDownloads: downloadStats.reduce((sum, t) => sum + t.totalDownloads, 0),
      totalViews: downloadStats.reduce((sum, t) => sum + t.views, 0),
      averageDownloadsPerTeaching: downloadStats.length > 0 
        ? (downloadStats.reduce((sum, t) => sum + t.totalDownloads, 0) / downloadStats.length).toFixed(0)
        : 0,
      mostDownloaded: downloadStats[0] || null,
      recentDownloads: downloadStats.reduce((sum, t) => sum + t.recentDownloads, 0)
    };
    
    console.log(`Admin ${admin.email} retrieved download tracking data`);
    
    return c.json({
      success: true,
      teachings: downloadStats,
      stats: overallStats
    });
  } catch (error) {
    console.error('Error fetching download tracking data:', error);
    return c.json({ error: 'Failed to fetch download tracking data' }, 500);
  }
});

// Generate presigned upload URL (for large files)
app.post('/make-server-a5af6191/upload-url', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    try {
      await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    await initializeStorageBuckets();
    
    const body = await c.req.json();
    const { fileName, fileType, fileSize, type, teachingId, blogId, referenceTitle } = body;
    
    if (!fileName || !fileType || !fileSize) {
      return c.json({ error: 'Missing required fields: fileName, fileType, fileSize' }, 400);
    }

    // File size limits: Videos=100MB, Audio=300MB, Documents=150MB, Images=100MB
    let maxSize = 100 * 1024 * 1024; // Default 100MB for images
    
    if (fileType.startsWith('video/')) {
      maxSize = 100 * 1024 * 1024; // 100MB for videos
    } else if (fileType.startsWith('audio/')) {
      maxSize = 300 * 1024 * 1024; // 300MB for audio
    } else if (fileType.includes('pdf') || fileType.includes('document') || 
               fileType.includes('word') || fileType.includes('text') ||
               fileType.includes('powerpoint') || fileType.includes('presentation')) {
      maxSize = 150 * 1024 * 1024; // 150MB for documents
    }
    
    if (fileSize > maxSize) {
      return c.json({ 
        error: `File size must be less than ${maxSize / 1024 / 1024}MB` 
      }, 400);
    }

    const timestamp = Date.now();
    const sanitizedName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const storagePath = `${timestamp}_${sanitizedName}`;
    
    let bucketName = 'make-a5af6191-teachings';
    
    if (fileType.startsWith('image/')) {
      bucketName = 'make-a5af6191-images';
    } else if (fileType.startsWith('video/')) {
      bucketName = 'make-a5af6191-videos';
    } else if (fileType.startsWith('audio/')) {
      bucketName = 'make-a5af6191-audio';
    } else if (fileType.includes('pdf') || fileType.includes('document') || 
               fileType.includes('word') || fileType.includes('text')) {
      bucketName = 'make-a5af6191-documents';
    }
    
    if (type && type.startsWith('blog-')) {
      bucketName = 'make-a5af6191-blog';
    }
    
    console.log(`Generating upload URL for ${fileName} (${fileType}) to bucket: ${bucketName}`);
    
    // Create signed upload URL
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(bucketName)
      .createSignedUploadUrl(storagePath);

    if (uploadError) {
      console.error('Upload URL generation error:', uploadError);
      return c.json({ error: 'Failed to generate upload URL: ' + uploadError.message }, 500);
    }

    // Store pending upload metadata
    await kv.set(`pending-upload:${timestamp}`, {
      id: timestamp.toString(),
      originalName: fileName,
      fileName: storagePath,
      size: fileSize,
      type: fileType,
      bucket: bucketName,
      category: type || 'general',
      teachingId: teachingId || null,
      blogId: blogId || null,
      referenceTitle: referenceTitle || null,
      contentType: teachingId ? 'teaching' : blogId ? 'blog' : null,
      uploadIp: c.req.header('x-forwarded-for') || 'unknown',
      createdAt: new Date().toISOString(),
      token: uploadData.token
    });

    console.log(`Generated upload URL for file ID: ${timestamp}`);
    
    return c.json({ 
      success: true, 
      uploadUrl: uploadData.signedUrl,
      token: uploadData.token,
      path: storagePath,
      fileId: timestamp.toString(),
      bucketName: bucketName
    });
  } catch (error) {
    console.error('Error generating upload URL:', error);
    return c.json({ error: 'Failed to generate upload URL: ' + error.message }, 500);
  }
});

// Confirm upload and save metadata
app.post('/make-server-a5af6191/upload-confirm', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    try {
      await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const body = await c.req.json();
    const { fileId, bucketName, path } = body;
    
    if (!fileId || !bucketName || !path) {
      return c.json({ error: 'Missing required fields: fileId, bucketName, path' }, 400);
    }

    // Retrieve pending upload metadata
    const pendingUpload = await kv.get(`pending-upload:${fileId}`);
    
    if (!pendingUpload) {
      return c.json({ error: 'Upload session not found or expired' }, 404);
    }

    // Create signed URL for access
    const { data: signedURL, error: signError } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(path, 60 * 60 * 24 * 365);

    if (signError) {
      console.error('Signed URL error:', signError);
      return c.json({ error: 'Failed to create access URL' }, 500);
    }

    const fileMetadata = {
      id: fileId,
      originalName: pendingUpload.originalName,
      fileName: path,
      size: pendingUpload.size,
      type: pendingUpload.type,
      bucket: bucketName,
      uploadedAt: new Date().toISOString(),
      url: signedURL.signedUrl,
      category: pendingUpload.category,
      downloads: 0,
      views: 0,
      mimeType: pendingUpload.type,
      extension: pendingUpload.originalName.split('.').pop()?.toLowerCase() || '',
      uploadIp: pendingUpload.uploadIp,
      teachingId: pendingUpload.teachingId,
      blogId: pendingUpload.blogId,
      referenceTitle: pendingUpload.referenceTitle,
      contentType: pendingUpload.contentType
    };

    await kv.set(`file:${fileId}`, fileMetadata);

    await kv.set(`upload:${fileId}`, {
      fileId: fileId,
      fileName: pendingUpload.originalName,
      fileSize: pendingUpload.size,
      fileType: pendingUpload.type,
      category: pendingUpload.category,
      timestamp: new Date().toISOString(),
      ip: pendingUpload.uploadIp
    });

    // Clean up pending upload
    await kv.del(`pending-upload:${fileId}`);

    console.log(`File upload confirmed: ${pendingUpload.originalName} (${pendingUpload.size} bytes) in ${bucketName}`);
    
    return c.json({ 
      success: true, 
      fileId: fileId,
      url: signedURL.signedUrl,
      metadata: fileMetadata
    });
  } catch (error) {
    console.error('Error confirming upload:', error);
    return c.json({ error: 'Failed to confirm upload: ' + error.message }, 500);
  }
});

app.post('/make-server-a5af6191/upload', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    try {
      await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    await initializeStorageBuckets();
    
    const contentType = c.req.header('content-type');
    if (!contentType?.includes('multipart/form-data')) {
      return c.json({ error: 'Content-Type must be multipart/form-data' }, 400);
    }

    const formData = await c.req.formData();
    const file = formData.get('file') as File;
    const type = formData.get('type') as string || 'general';
    const teachingId = formData.get('teachingId') as string || null;
    const blogId = formData.get('blogId') as string || null;
    const referenceTitle = formData.get('referenceTitle') as string || null;
    
    if (!file) {
      return c.json({ error: 'No file provided' }, 400);
    }

    // File size limits: Videos=100MB, Audio=300MB, Documents=150MB, Images=100MB
    let maxSize = 100 * 1024 * 1024; // Default 100MB for images
    
    if (file.type.startsWith('video/')) {
      maxSize = 100 * 1024 * 1024; // 100MB for videos
    } else if (file.type.startsWith('audio/')) {
      maxSize = 300 * 1024 * 1024; // 300MB for audio
    } else if (file.type.includes('pdf') || file.type.includes('document') || 
               file.type.includes('word') || file.type.includes('text') ||
               file.type.includes('powerpoint') || file.type.includes('presentation')) {
      maxSize = 150 * 1024 * 1024; // 150MB for documents
    }
    
    if (file.size > maxSize) {
      return c.json({ 
        error: `File size must be less than ${maxSize / 1024 / 1024}MB` 
      }, 400);
    }

    const timestamp = Date.now();
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const fileName = `${timestamp}_${sanitizedName}`;
    
    let bucketName = 'make-a5af6191-teachings';
    
    if (file.type.startsWith('image/')) {
      bucketName = 'make-a5af6191-images';
    } else if (file.type.startsWith('video/')) {
      bucketName = 'make-a5af6191-videos';
    } else if (file.type.startsWith('audio/')) {
      bucketName = 'make-a5af6191-audio';
    } else if (file.type.includes('pdf') || file.type.includes('document') || 
               file.type.includes('word') || file.type.includes('text')) {
      bucketName = 'make-a5af6191-documents';
    }
    
    if (type.startsWith('blog-')) {
      bucketName = 'make-a5af6191-blog';
    }
    
    console.log(`Uploading file ${file.name} (${file.type}) to bucket: ${bucketName}`);
    
    try {
      const { error: bucketCheckError } = await supabase.storage.getBucket(bucketName);
      if (bucketCheckError && bucketCheckError.message.includes('not be found')) {
        console.log(`Bucket ${bucketName} not found, creating it...`);
        const { error: createError } = await supabase.storage.createBucket(bucketName, {
          public: false,
          allowedMimeTypes: ['image/*', 'video/*', 'audio/*', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/*']
        });
        
        if (createError && !createError.message?.includes('already exists')) {
          console.error(`Failed to create bucket ${bucketName}:`, createError);
          bucketName = 'make-a5af6191-teachings';
          console.log(`Falling back to default bucket: ${bucketName}`);
        }
      }
    } catch (bucketError) {
      console.error(`Error checking/creating bucket ${bucketName}:`, bucketError);
      bucketName = 'make-a5af6191-teachings';
      console.log(`Falling back to default bucket: ${bucketName}`);
    }
    
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(fileName, file, {
        contentType: file.type,
        duplex: 'half'
      });

    if (error) {
      console.error('Upload error:', error);
      return c.json({ error: 'Upload failed: ' + error.message }, 500);
    }

    const { data: signedURL, error: signError } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(fileName, 60 * 60 * 24 * 365);

    if (signError) {
      console.error('Signed URL error:', signError);
      return c.json({ error: 'Failed to create access URL' }, 500);
    }

    const fileMetadata = {
      id: timestamp.toString(),
      originalName: file.name,
      fileName: fileName,
      size: file.size,
      type: file.type,
      bucket: bucketName,
      uploadedAt: new Date().toISOString(),
      url: signedURL.signedUrl,
      category: type,
      downloads: 0,
      views: 0,
      mimeType: file.type,
      extension: file.name.split('.').pop()?.toLowerCase() || '',
      uploadIp: c.req.header('x-forwarded-for') || 'unknown',
      teachingId: teachingId,
      blogId: blogId,
      referenceTitle: referenceTitle,
      contentType: teachingId ? 'teaching' : blogId ? 'blog' : null
    };

    await kv.set(`file:${timestamp}`, fileMetadata);

    await kv.set(`upload:${timestamp}`, {
      fileId: timestamp.toString(),
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      category: type,
      timestamp: new Date().toISOString(),
      ip: c.req.header('x-forwarded-for') || 'unknown'
    });

    console.log(`File uploaded: ${file.name} (${file.size} bytes) to ${bucketName}`);
    
    return c.json({ 
      success: true, 
      fileId: timestamp.toString(),
      url: signedURL.signedUrl,
      metadata: fileMetadata
    });
  } catch (error) {
    console.error('Error uploading file:', error);
    return c.json({ error: 'Upload failed: ' + error.message }, 500);
  }
});

app.get('/make-server-a5af6191/files/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const trackView = c.req.query('track') === 'true';
    const fileMetadata = await kv.get(`file:${id}`);
    
    if (!fileMetadata) {
      return c.json({ error: 'File not found' }, 404);
    }

    const { data: signedURL, error } = await supabase.storage
      .from(fileMetadata.bucket)
      .createSignedUrl(fileMetadata.fileName, 60 * 60);

    if (error) {
      console.error('Error creating signed URL:', error);
      return c.json({ error: 'Failed to access file' }, 500);
    }

    if (trackView) {
      fileMetadata.views = (fileMetadata.views || 0) + 1;
      await kv.set(`file:${id}`, fileMetadata);
      
      await kv.set(`file-view:${Date.now()}:${id}`, {
        fileId: id,
        fileName: fileMetadata.originalName,
        timestamp: new Date().toISOString(),
        ip: c.req.header('x-forwarded-for') || 'unknown'
      });
    }

    return c.json({
      ...fileMetadata,
      url: signedURL.signedUrl
    });
  } catch (error) {
    console.error('Error fetching file:', error);
    return c.json({ error: 'Failed to fetch file' }, 500);
  }
});

app.post('/make-server-a5af6191/files/:id/download', async (c) => {
  try {
    const id = c.req.param('id');
    const fileMetadata = await kv.get(`file:${id}`);
    
    if (!fileMetadata) {
      return c.json({ error: 'File not found' }, 404);
    }

    fileMetadata.downloads = (fileMetadata.downloads || 0) + 1;
    await kv.set(`file:${id}`, fileMetadata);
    
    await kv.set(`file-download:${Date.now()}:${id}`, {
      fileId: id,
      fileName: fileMetadata.originalName,
      fileSize: fileMetadata.size,
      fileType: fileMetadata.type,
      timestamp: new Date().toISOString(),
      ip: c.req.header('x-forwarded-for') || 'unknown'
    });

    const { data: signedURL, error } = await supabase.storage
      .from(fileMetadata.bucket)
      .createSignedUrl(fileMetadata.fileName, 60 * 5);

    if (error) {
      console.error('Error creating download URL:', error);
      return c.json({ error: 'Failed to create download URL' }, 500);
    }

    console.log(`File download tracked: ${fileMetadata.originalName} (${fileMetadata.downloads} total downloads)`);

    return c.json({
      success: true,
      downloadUrl: signedURL.signedUrl,
      downloads: fileMetadata.downloads,
      fileName: fileMetadata.originalName
    });
  } catch (error) {
    console.error('Error tracking file download:', error);
    return c.json({ error: 'Failed to track download' }, 500);
  }
});

app.delete('/make-server-a5af6191/files/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const id = c.req.param('id');
    const fileMetadata = await kv.get(`file:${id}`);
    
    if (!fileMetadata) {
      return c.json({ error: 'File not found' }, 404);
    }

    await supabase.storage
      .from(fileMetadata.bucket)
      .remove([fileMetadata.fileName]);
    
    await kv.del(`file:${id}`);
    
    await logAdminAction(admin.id, admin.email, 'delete', 'file', id, {
      fileName: fileMetadata.originalName,
      fileType: fileMetadata.type,
      fileSize: fileMetadata.size,
      category: fileMetadata.category
    });
    
    console.log(`File deleted by ${admin.email}: ${fileMetadata.originalName} (ID: ${id})`);

    return c.json({
      success: true,
      message: `File "${fileMetadata.originalName}" deleted successfully`
    });
  } catch (error) {
    console.error('Error deleting file:', error);
    return c.json({ error: 'Failed to delete file' }, 500);
  }
});

app.get('/make-server-a5af6191/files', async (c) => {
  try {
    const category = c.req.query('category');
    const type = c.req.query('type');
    const limit = parseInt(c.req.query('limit') || '20');
    const offset = parseInt(c.req.query('offset') || '0');
    
    let files = await kv.getByPrefix('file:');
    
    if (category) {
      files = files.filter(f => f.category === category);
    }
    
    if (type) {
      files = files.filter(f => f.type?.startsWith(type));
    }
    
    files.sort((a, b) => new Date(b.uploadedAt || '').getTime() - new Date(a.uploadedAt || '').getTime());
    
    const totalFiles = files.length;
    const paginatedFiles = files.slice(offset, offset + limit);
    
    const filesWithUrls = await Promise.all(
      paginatedFiles.map(async (file) => {
        try {
          const { data: signedURL } = await supabase.storage
            .from(file.bucket)
            .createSignedUrl(file.fileName, 60 * 60);
          
          return {
            ...file,
            url: signedURL?.signedUrl || file.url
          };
        } catch (error) {
          console.error(`Error creating signed URL for file ${file.id}:`, error);
          return file;
        }
      })
    );
    
    return c.json({
      files: filesWithUrls,
      pagination: {
        total: totalFiles,
        limit,
        offset,
        hasMore: offset + limit < totalFiles
      }
    });
  } catch (error) {
    console.error('Error fetching files:', error);
    return c.json({ error: 'Failed to fetch files' }, 500);
  }
});

app.post('/make-server-a5af6191/prayer-request', async (c) => {
  try {
    const { name, email, phone, request, category, urgent = false, anonymous = false } = await c.req.json();
    
    if (!name || !request) {
      return c.json({ error: 'Name and prayer request are required' }, 400);
    }
    
    const prayerRequest = {
      id: Date.now().toString(),
      name: anonymous ? 'Anonymous' : name,
      email: anonymous ? '' : (email || ''),
      phone: anonymous ? '' : (phone || ''),
      request,
      category: category || 'General',
      urgent,
      anonymous,
      timestamp: new Date().toISOString(),
      status: 'new',
      prayed: false
    };
    
    await kv.set(`prayer:${prayerRequest.id}`, prayerRequest);
    
    console.log(`New prayer request from ${anonymous ? 'Anonymous' : name}: ${category || 'General'}`);
    
    return c.json({ success: true, message: 'Prayer request submitted successfully!' });
  } catch (error) {
    console.error('Error submitting prayer request:', error);
    return c.json({ error: 'Failed to submit prayer request' }, 500);
  }
});

app.post('/make-server-a5af6191/counseling-request', async (c) => {
  try {
    const { 
      name, email, phone, age, gender, maritalStatus, 
      sessionType, preferredDate, preferredTime, 
      concerns, previousCounseling, urgencyLevel, 
      preferredCounselor 
    } = await c.req.json();
    
    if (!name || !email || !phone || !concerns) {
      return c.json({ error: 'Name, email, phone, and concerns are required' }, 400);
    }
    
    const counselingRequest = {
      id: Date.now().toString(),
      name,
      email,
      phone,
      age: age || '',
      gender: gender || '',
      maritalStatus: maritalStatus || '',
      sessionType: sessionType || 'individual',
      preferredDate: preferredDate || '',
      preferredTime: preferredTime || '',
      concerns,
      previousCounseling: previousCounseling || false,
      urgencyLevel: urgencyLevel || 'normal',
      preferredCounselor: preferredCounselor || '',
      timestamp: new Date().toISOString(),
      status: 'pending',
      assigned: false
    };
    
    await kv.set(`counseling:${counselingRequest.id}`, counselingRequest);
    
    console.log(`New counseling request from ${name}: ${urgencyLevel} priority`);
    
    return c.json({ 
      success: true, 
      message: 'Counseling request submitted successfully! We will contact you within 24 hours.' 
    });
  } catch (error) {
    console.error('Error submitting counseling request:', error);
    return c.json({ error: 'Failed to submit counseling request' }, 500);
  }
});

app.get('/make-server-a5af6191/whatsapp/:type?', async (c) => {
  try {
    const type = c.req.param('type') || 'general';
    const message = c.req.query('message') || '';
    
    const whatsappNumbers = {
      general: '+254700000000',
      prayer: '+254700000001',
      counseling: '+254700000002',
      youth: '+254700000003',
      admin: '+254700000004'
    };
    
    const phoneNumber = whatsappNumbers[type as keyof typeof whatsappNumbers] || whatsappNumbers.general;
    
    let defaultMessage = '';
    switch (type) {
      case 'prayer':
        defaultMessage = 'Hello, I would like to submit a prayer request.';
        break;
      case 'counseling':
        defaultMessage = 'Hello, I would like to schedule a counseling session.';
        break;
      case 'youth':
        defaultMessage = 'Hello, I have a question about youth ministry.';
        break;
      case 'admin':
        defaultMessage = 'Hello, I have an administrative question.';
        break;
      default:
        defaultMessage = 'Hello, I have a question about Pillars Ministry.';
    }
    
    const finalMessage = message || defaultMessage;
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(finalMessage)}`;
    
    await kv.set(`whatsapp:${Date.now()}`, {
      type,
      message: finalMessage,
      timestamp: new Date().toISOString(),
      ip: c.req.header('x-forwarded-for') || 'unknown'
    });
    
    return c.redirect(whatsappUrl);
  } catch (error) {
    console.error('Error handling WhatsApp redirect:', error);
    return c.json({ error: 'Failed to redirect to WhatsApp' }, 500);
  }
});

app.get('/make-server-a5af6191/search', async (c) => {
  try {
    const query = c.req.query('q');
    if (!query) {
      return c.json({ error: 'Search query required' }, 400);
    }
    
    const searchLower = query.toLowerCase();
    
    const teachings = await kv.getByPrefix('teaching:');
    const teachingResults = teachings.filter(t => 
      t.title?.toLowerCase().includes(searchLower) ||
      t.description?.toLowerCase().includes(searchLower) ||
      t.speaker?.toLowerCase().includes(searchLower) ||
      t.category?.toLowerCase().includes(searchLower)
    );
    
    const blogs = await kv.getByPrefix('blog:');
    const blogResults = blogs.filter(b => 
      b.title?.toLowerCase().includes(searchLower) ||
      b.content?.toLowerCase().includes(searchLower) ||
      b.excerpt?.toLowerCase().includes(searchLower) ||
      b.author?.toLowerCase().includes(searchLower)
    );
    
    const faqs = await kv.getByPrefix('faq:');
    const faqResults = faqs.filter(f => 
      f.question?.toLowerCase().includes(searchLower) ||
      f.answer?.toLowerCase().includes(searchLower)
    );
    
    const results = {
      query,
      teachings: teachingResults,
      blogs: blogResults,
      faqs: faqResults,
      totalResults: teachingResults.length + blogResults.length + faqResults.length
    };
    
    await kv.set(`search:${Date.now()}`, {
      query,
      results: results.totalResults,
      timestamp: new Date().toISOString(),
      ip: c.req.header('x-forwarded-for') || 'unknown'
    });
    
    return c.json(results);
  } catch (error) {
    console.error('Error performing search:', error);
    return c.json({ error: 'Search failed' }, 500);
  }
});

app.get('/make-server-a5af6191/health', async (c) => {
  try {
    const { data: buckets, error } = await supabase.storage.listBuckets();
    
    return c.json({ 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      storageAvailable,
      bucketsAvailable: buckets?.length || 0,
      bucketNames: buckets?.map(b => b.name) || [],
      storageError: error?.message || null
    });
  } catch (error) {
    return c.json({ 
      status: 'error', 
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error'
    }, 500);
  }
});

app.get('/make-server-a5af6191/debug/storage', async (c) => {
  try {
    const { data: buckets, error } = await supabase.storage.listBuckets();
    
    return c.json({
      buckets: buckets || [],
      error: error?.message || null,
      storageAvailable,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    return c.json({
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, 500);
  }
});

app.post('/make-server-a5af6191/teachings', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const teachingData = await c.req.json();
    
    if (!teachingData.title || !teachingData.title.trim()) {
      return c.json({ error: 'Title is required' }, 400);
    }
    
    if (teachingData.title.trim().length < 3) {
      return c.json({ error: 'Title must be at least 3 characters long' }, 400);
    }
    
    if (!teachingData.description || !teachingData.description.trim()) {
      return c.json({ error: 'Description is required' }, 400);
    }
    
    if (teachingData.description.trim().length < 10) {
      return c.json({ error: 'Description must be at least 10 characters long' }, 400);
    }
    
    if (!teachingData.speaker || !teachingData.speaker.trim()) {
      return c.json({ error: 'Speaker name is required' }, 400);
    }
    
    if (!teachingData.theme || !teachingData.theme.trim()) {
      return c.json({ error: 'Theme is required' }, 400);
    }
    
    if (!teachingData.category || !teachingData.category.trim()) {
      return c.json({ error: 'Category is required' }, 400);
    }
    
    if (teachingData.date) {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(teachingData.date)) {
        return c.json({ error: 'Invalid date format. Use YYYY-MM-DD' }, 400);
      }
      const parsedDate = new Date(teachingData.date);
      if (isNaN(parsedDate.getTime())) {
        return c.json({ error: 'Invalid date. Please provide a valid date.' }, 400);
      }
    } else {
      teachingData.date = new Date().toISOString().split('T')[0];
    }
    
    const teaching = {
      id: Date.now().toString(),
      ...teachingData,
      createdAt: new Date().toISOString(),
      createdBy: admin.email,
      views: 0,
      downloads: 0
    };
    
    await kv.set(`teaching:${teaching.id}`, teaching);
    
    await logAdminAction(admin.id, admin.email, 'create_teaching', 'teaching', teaching.id, {
      title: teaching.title,
      speaker: teaching.speaker
    });
    
    console.log(`Teaching created by ${admin.email}: ${teaching.title}`);
    
    try {
      const subscribers = await kv.getByPrefix('subscription:');
      const activeSubscribers = subscribers.filter(sub => sub.status === 'active');
      
      if (activeSubscribers.length > 0) {
        const { sendNewTeachingNotification } = await import('./email-service.tsx');
        await sendNewTeachingNotification(activeSubscribers, {
          title: teaching.title,
          description: teaching.description,
          speaker: teaching.speaker,
          theme: teaching.theme || 'General',
          category: teaching.category || 'Other',
          url: `https://pillarsministry.co.ke/teachings/${teaching.id}`
        });
        console.log(`Teaching notification sent to ${activeSubscribers.length} subscribers`);
      }
    } catch (emailError) {
      console.error('Error sending teaching notification:', emailError);
    }
    
    return c.json({ success: true, teaching });
  } catch (error) {
    console.error('Error creating teaching:', error);
    return c.json({ error: 'Failed to create teaching' }, 500);
  }
});

app.put('/make-server-a5af6191/teachings/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const id = c.req.param('id');
    const teachingData = await c.req.json();
    
    const existingTeaching = await kv.get(`teaching:${id}`);
    if (!existingTeaching) {
      return c.json({ error: 'Teaching not found' }, 404);
    }
    
    const updatedTeaching = {
      ...existingTeaching,
      ...teachingData,
      updatedAt: new Date().toISOString(),
      updatedBy: admin.email
    };
    
    await kv.set(`teaching:${id}`, updatedTeaching);
    
    await logAdminAction(admin.id, admin.email, 'update_teaching', 'teaching', id, {
      title: updatedTeaching.title,
      changes: Object.keys(teachingData)
    });
    
    console.log(`Teaching updated by ${admin.email}: ${updatedTeaching.title}`);
    
    return c.json({ success: true, teaching: updatedTeaching });
  } catch (error) {
    console.error('Error updating teaching:', error);
    return c.json({ error: 'Failed to update teaching' }, 500);
  }
});

app.post('/make-server-a5af6191/teachings/cleanup-invalid', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.SUPER_ADMIN);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const allTeachings = await kv.getByPrefix('teaching:');
    const invalidTeachings = allTeachings.filter(teaching => {
      const hasInvalidTitle = !teaching.title || teaching.title.trim().length < 3;
      const hasInvalidDescription = !teaching.description || teaching.description.trim().length < 10;
      const hasInvalidSpeaker = !teaching.speaker || teaching.speaker.trim().length < 1;
      const hasInvalidTheme = !teaching.theme || teaching.theme.trim().length < 1;
      const hasInvalidCategory = !teaching.category || teaching.category.trim().length < 1;
      
      let hasInvalidDate = false;
      if (teaching.date) {
        if (teaching.date === 'Invalid Date') {
          hasInvalidDate = true;
        } else {
          const parsedDate = new Date(teaching.date);
          if (isNaN(parsedDate.getTime())) {
            hasInvalidDate = true;
          }
        }
      } else {
        hasInvalidDate = true;
      }
      
      return hasInvalidTitle || hasInvalidDescription || hasInvalidSpeaker || 
             hasInvalidTheme || hasInvalidCategory || hasInvalidDate;
    });
    
    console.log(`Found ${invalidTeachings.length} invalid teachings to clean up`);
    
    const deletedIds = [];
    for (const teaching of invalidTeachings) {
      try {
        const allFiles = await kv.getByPrefix('file:');
        const teachingFiles = allFiles.filter(file => file.teachingId === teaching.id);
        
        for (const fileMetadata of teachingFiles) {
          try {
            if (fileMetadata.bucket && fileMetadata.fileName) {
              await supabase.storage
                .from(fileMetadata.bucket)
                .remove([fileMetadata.fileName]);
            }
            await kv.del(`file:${fileMetadata.id}`);
          } catch (error) {
            console.error(`Error deleting file ${fileMetadata.id}:`, error);
          }
        }
        
        try {
          await kv.del(`teaching:${teaching.id}`);
        } catch (e) {
          console.error(`Error deleting teaching:${teaching.id}`, e);
        }
        
        try {
          await kv.del(`teaching:featured:${teaching.id}`);
        } catch (e) {
          console.error(`Error deleting teaching:featured:${teaching.id}`, e);
        }
        
        deletedIds.push(teaching.id);
        
        console.log(`Deleted invalid teaching: ${teaching.title || 'Untitled'} (ID: ${teaching.id})`);
      } catch (error) {
        console.error(`Error deleting teaching ${teaching.id}:`, error);
      }
    }
    
    await logAdminAction(admin.id, admin.email, 'cleanup_invalid_teachings', 'teaching', 'bulk', {
      count: deletedIds.length,
      deletedIds
    });
    
    return c.json({ 
      success: true, 
      message: `Cleaned up ${deletedIds.length} invalid teachings`,
      deletedIds
    });
  } catch (error) {
    console.error('Error cleaning up invalid teachings:', error);
    return c.json({ error: 'Failed to cleanup invalid teachings' }, 500);
  }
});

app.delete('/make-server-a5af6191/teachings/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const id = c.req.param('id');
    
    if (!id || id.trim() === '') {
      return c.json({ error: 'Invalid teaching ID' }, 400);
    }
    
    const teaching = await kv.get(`teaching:${id}`) || await kv.get(`teaching:featured:${id}`);
    
    if (!teaching) {
      console.log(`Teaching ${id} not found, attempting cleanup of orphaned data...`);
      try {
        await kv.del(`teaching:${id}`);
        await kv.del(`teaching:featured:${id}`);
        const allFiles = await kv.getByPrefix('file:');
        const orphanedFiles = allFiles.filter(file => file.teachingId === id);
        for (const file of orphanedFiles) {
          try {
            if (file.bucket && file.fileName) {
              await supabase.storage.from(file.bucket).remove([file.fileName]);
            }
            await kv.del(`file:${file.id}`);
            console.log(`Cleaned up orphaned file: ${file.id}`);
          } catch (fileCleanupError) {
            console.error(`Error cleaning up orphaned file ${file.id}:`, fileCleanupError);
          }
        }
        return c.json({ success: true, message: 'Teaching was already deleted or orphaned data cleaned up' });
      } catch (cleanupError) {
        console.error('Error during orphaned data cleanup:', cleanupError);
      }
      return c.json({ error: 'Teaching not found' }, 404);
    }
    
    try {
      const allFiles = await kv.getByPrefix('file:');
      const teachingFiles = allFiles.filter(file => file.teachingId === id);
      
      for (const fileMetadata of teachingFiles) {
        try {
          await supabase.storage
            .from(fileMetadata.bucket)
            .remove([fileMetadata.fileName]);
          
          await kv.del(`file:${fileMetadata.id}`);
          
          console.log(`Deleted associated file: ${fileMetadata.originalName}`);
        } catch (error) {
          console.error(`Error deleting file ${fileMetadata.id}:`, error);
        }
      }
    } catch (error) {
      console.error('Error deleting teaching files:', error);
    }
    
    if (teaching.formats) {
      for (const [formatType, formatData] of Object.entries(teaching.formats)) {
        if (formatData && typeof formatData === 'object' && 'fileId' in formatData) {
          try {
            const fileMetadata = await kv.get(`file:${formatData.fileId}`);
            if (fileMetadata) {
              await supabase.storage
                .from(fileMetadata.bucket)
                .remove([fileMetadata.fileName]);
              
              await kv.del(`file:${formatData.fileId}`);
              
              console.log(`Deleted legacy file: ${fileMetadata.originalName}`);
            }
          } catch (error) {
            console.error(`Error deleting legacy file ${formatData.fileId}:`, error);
          }
        }
      }
    }
    
    if (await kv.get(`teaching:featured:${id}`)) {
      await kv.del(`teaching:featured:${id}`);
    } else {
      await kv.del(`teaching:${id}`);
    }
    
    console.log(`Teaching deleted: ${teaching.title}`);
    
    await logAdminAction(admin.id, admin.email, 'delete_teaching', 'teaching', id, {
      title: teaching.title,
      speaker: teaching.speaker
    });
    
    return c.json({ success: true, message: 'Teaching deleted successfully' });
  } catch (error) {
    console.error('Error deleting teaching:', error);
    return c.json({ error: 'Failed to delete teaching' }, 500);
  }
});

app.post('/make-server-a5af6191/blog', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const blogData = await c.req.json();
    
    if (!blogData.title || !blogData.content || !blogData.author) {
      return c.json({ error: 'Title, content, and author are required' }, 400);
    }
    
    const blog = {
      id: Date.now().toString(),
      ...blogData,
      createdAt: new Date().toISOString(),
      createdBy: admin.email,
      views: 0
    };
    
    await kv.set(`blog:${blog.id}`, blog);
    
    await logAdminAction(admin.id, admin.email, 'create_blog', 'blog', blog.id, {
      title: blog.title,
      author: blog.author
    });
    
    console.log(`Blog post created by ${admin.email}: ${blog.title}`);
    
    try {
      const subscribers = await kv.getByPrefix('subscription:');
      const activeSubscribers = subscribers.filter(sub => sub.status === 'active');
      
      if (activeSubscribers.length > 0) {
        const { sendNewBlogNotification } = await import('./email-service.tsx');
        await sendNewBlogNotification(activeSubscribers, {
          title: blog.title,
          excerpt: blog.excerpt || blog.content.substring(0, 200) + '...',
          author: blog.author,
          category: blog.category || 'Other',
          image: blog.image,
          url: `https://pillarsministry.com/blog/${blog.id}`
        });
        console.log(`Blog notification sent to ${activeSubscribers.length} subscribers`);
      }
    } catch (emailError) {
      console.error('Error sending blog notification:', emailError);
    }
    
    return c.json({ success: true, blog });
  } catch (error) {
    console.error('Error creating blog post:', error);
    return c.json({ error: 'Failed to create blog post' }, 500);
  }
});

app.put('/make-server-a5af6191/blog/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const id = c.req.param('id');
    const blogData = await c.req.json();
    
    const existingBlog = await kv.get(`blog:${id}`);
    if (!existingBlog) {
      return c.json({ error: 'Blog post not found' }, 404);
    }
    
    const updatedBlog = {
      ...existingBlog,
      ...blogData,
      updatedAt: new Date().toISOString(),
      updatedBy: admin.email
    };
    
    await kv.set(`blog:${id}`, updatedBlog);
    
    if (existingBlog.status === 'draft' && updatedBlog.status === 'published') {
      try {
        await notifySubscribers(updatedBlog, 'blog');
      } catch (error) {
        console.error('Error notifying subscribers:', error);
      }
    }
    
    await logAdminAction(admin.id, admin.email, 'update_blog', 'blog', id, {
      title: updatedBlog.title,
      changes: Object.keys(blogData)
    });
    
    console.log(`Blog post updated by ${admin.email}: ${updatedBlog.title}`);
    
    return c.json({ success: true, blog: updatedBlog });
  } catch (error) {
    console.error('Error updating blog post:', error);
    return c.json({ error: 'Failed to update blog post' }, 500);
  }
});

app.delete('/make-server-a5af6191/blog/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const id = c.req.param('id');
    
    const post = await kv.get(`blog:${id}`);
    
    if (!post) {
      return c.json({ error: 'Blog post not found' }, 404);
    }
    
    try {
      const allFiles = await kv.getByPrefix('file:');
      const blogFiles = allFiles.filter(file => file.blogId === id);
      
      for (const fileMetadata of blogFiles) {
        try {
          await supabase.storage
            .from(fileMetadata.bucket)
            .remove([fileMetadata.fileName]);
          
          await kv.del(`file:${fileMetadata.id}`);
          
          console.log(`Deleted associated file: ${fileMetadata.originalName}`);
        } catch (error) {
          console.error(`Error deleting file ${fileMetadata.id}:`, error);
        }
      }
    } catch (error) {
      console.error('Error deleting blog files:', error);
    }
    
    if (post.image && post.image.includes('supabase.co')) {
      try {
        const fileName = post.image.split('/').pop();
        if (fileName) {
          await supabase.storage
            .from('make-a5af6191-blog')
            .remove([fileName]);
          
          console.log(`Deleted blog image: ${fileName}`);
        }
      } catch (error) {
        console.error(`Error deleting blog image:`, error);
      }
    }
    
    await kv.del(`blog:${id}`);
    
    console.log(`Blog post deleted: ${post.title}`);
    
    await logAdminAction(admin.id, admin.email, 'delete_blog', 'blog', id, {
      title: post.title,
      author: post.author
    });
    
    return c.json({ success: true, message: 'Blog post deleted successfully' });
  } catch (error) {
    console.error('Error deleting blog post:', error);
    return c.json({ error: 'Failed to delete blog post' }, 500);
  }
});

app.get('/make-server-a5af6191/themes/teachings', async (c) => {
  try {
    const themes = await kv.get('teaching:themes') || ['Marriage', 'Wisdom', 'Foundation'];
    console.log('GET /themes/teachings - Fetched themes:', themes);
    return c.json(themes);
  } catch (error) {
    console.error('Error fetching themes:', error);
    return c.json(['Marriage', 'Wisdom', 'Foundation']);
  }
});

app.put('/make-server-a5af6191/themes/teachings', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    let admin;
    try {
      admin = await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Admin access required' }, 401);
    }
    
    const { themes } = await c.req.json();
    
    if (!Array.isArray(themes) || themes.length === 0) {
      return c.json({ error: 'Themes must be a non-empty array' }, 400);
    }
    
    await kv.set('teaching:themes', themes);
    console.log('PUT /themes/teachings - Saved themes to KV store:', themes);
    
    await createAuditLog(admin, 'update_themes', 'settings', 'themes', {
      themes: themes
    });
    
    console.log(`Themes updated by ${admin.email}: ${themes.join(', ')}`);
    
    return c.json({ success: true, themes });
  } catch (error) {
    console.error('Error updating themes:', error);
    return c.json({ error: 'Failed to update themes' }, 500);
  }
});

app.post('/make-server-a5af6191/admin/verify', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      console.log('Admin verify failed: No access token provided');
      return c.json({ error: 'Access token required' }, 401);
    }

    console.log('Verifying admin with access token...');
    const admin = await verifyAdmin(accessToken);
    
    if (!admin) {
      console.log('Admin verify failed: User is not registered as an admin');
      console.log('💡 TIP: Use the "First Time Setup" button to create your admin account');
      return c.json({ 
        error: 'Not an admin',
        message: 'This account is not registered as an administrator. Please complete the First Time Setup to create your admin account.'
      }, 403);
    }

    await createAuditLog(admin, 'admin_login', 'auth', admin.id, {
      loginTime: new Date().toISOString()
    }, c.req.header('x-forwarded-for'));

    console.log(`✓ Admin verified: ${admin.email} (${admin.role})`);
    
    return c.json({ 
      success: true, 
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        lastLogin: admin.lastLogin
      }
    });
  } catch (error) {
    console.error('Admin verification error:', error);
    return c.json({ error: 'Verification failed' }, 500);
  }
});

app.post('/make-server-a5af6191/admin/create', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Access token required' }, 401);
    }

    let requestingAdmin;
    try {
      requestingAdmin = await requireAdmin(accessToken, AdminRole.SUPER_ADMIN);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Super admin access required' }, 403);
    }
    
    const newAdminData = await c.req.json();
    const { email, name, role, password } = newAdminData;
    
    if (!email || !name || !role) {
      return c.json({ error: 'Email, name, and role are required' }, 400);
    }

    if (password && password.length < 8) {
      return c.json({ error: 'Password must be at least 8 characters' }, 400);
    }

    if (!Object.values(AdminRole).includes(role)) {
      return c.json({ error: 'Invalid role specified' }, 400);
    }

    const newAdmin = await createAdmin(requestingAdmin, { email, name, role, password });
    
    console.log(`New admin created: ${newAdmin.email} (${newAdmin.role}) by ${requestingAdmin.email}`);
    
    return c.json({ 
      success: true, 
      admin: {
        id: newAdmin.id,
        email: newAdmin.email,
        name: newAdmin.name,
        role: newAdmin.role,
        createdAt: newAdmin.createdAt
      },
      message: password ? 'Admin created successfully. Share the password securely with the new admin.' : 'Admin created successfully. Login credentials will be provided separately.'
    });
  } catch (error) {
    console.error('Admin creation error:', error);
    return c.json({ 
      error: error.message || 'Failed to create admin'
    }, error.message?.includes('Unauthorized') || error.message?.includes('Forbidden') ? 403 : 500);
  }
});

app.get('/make-server-a5af6191/admin/list', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Access token required' }, 401);
    }

    let requestingAdmin;
    try {
      requestingAdmin = await requireAdmin(accessToken, AdminRole.SUPER_ADMIN);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Super admin access required' }, 403);
    }
    
    const admins = await getAllAdmins(requestingAdmin);
    
    const sanitizedAdmins = admins.map(admin => ({
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      createdAt: admin.createdAt,
      lastLogin: admin.lastLogin,
      createdBy: admin.createdBy
    }));
    
    return c.json({ success: true, admins: sanitizedAdmins });
  } catch (error) {
    console.error('Error fetching admins:', error);
    return c.json({ 
      error: error.message || 'Failed to fetch admins'
    }, error.message?.includes('Unauthorized') || error.message?.includes('Forbidden') ? 403 : 500);
  }
});

app.put('/make-server-a5af6191/admin/:adminId/role', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Access token required' }, 401);
    }

    let requestingAdmin;
    try {
      requestingAdmin = await requireAdmin(accessToken, AdminRole.SUPER_ADMIN);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Super admin access required' }, 403);
    }
    
    const adminIdToUpdate = c.req.param('adminId');
    const { role } = await c.req.json();
    
    if (!adminIdToUpdate || !role) {
      return c.json({ error: 'Admin ID and role are required' }, 400);
    }

    if (!['super_admin', 'editor', 'moderator'].includes(role)) {
      return c.json({ error: 'Invalid role' }, 400);
    }

    await updateAdminRole(requestingAdmin, adminIdToUpdate, role as AdminRole);
    
    return c.json({ success: true, message: 'Admin role updated successfully' });
  } catch (error) {
    console.error('Error updating admin role:', error);
    return c.json({ 
      error: error.message || 'Failed to update admin role'
    }, error.message?.includes('Unauthorized') || error.message?.includes('Forbidden') ? 403 : 500);
  }
});

app.delete('/make-server-a5af6191/admin/:adminId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Access token required' }, 401);
    }

    let requestingAdmin;
    try {
      requestingAdmin = await requireAdmin(accessToken, AdminRole.SUPER_ADMIN);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Super admin access required' }, 403);
    }
    
    const adminIdToDelete = c.req.param('adminId');
    
    if (!adminIdToDelete) {
      return c.json({ error: 'Admin ID required' }, 400);
    }

    await deleteAdmin(requestingAdmin, adminIdToDelete);
    
    console.log(`Admin deleted: ${adminIdToDelete} by ${requestingAdmin.email}`);
    
    return c.json({ success: true, message: 'Admin deleted successfully' });
  } catch (error) {
    console.error('Error deleting admin:', error);
    return c.json({ 
      error: error.message || 'Failed to delete admin'
    }, error.message?.includes('Unauthorized') || error.message?.includes('Forbidden') ? 403 : 500);
  }
});

app.get('/make-server-a5af6191/admin/:adminId/details', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Access token required' }, 401);
    }

    let requestingAdmin;
    try {
      requestingAdmin = await requireAdmin(accessToken, AdminRole.SUPER_ADMIN);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Super admin access required' }, 403);
    }
    
    const adminId = c.req.param('adminId');
    
    if (!adminId) {
      return c.json({ error: 'Admin ID required' }, 400);
    }

    const admin = await getAdminDetails(requestingAdmin, adminId);
    
    return c.json({ success: true, admin });
  } catch (error) {
    console.error('Error fetching admin details:', error);
    return c.json({ 
      error: error.message || 'Failed to fetch admin details'
    }, error.message?.includes('Unauthorized') || error.message?.includes('Forbidden') ? 403 : 500);
  }
});

app.put('/make-server-a5af6191/admin/:adminId/details', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Access token required' }, 401);
    }

    let requestingAdmin;
    try {
      requestingAdmin = await requireAdmin(accessToken, AdminRole.SUPER_ADMIN);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Super admin access required' }, 403);
    }
    
    const adminIdToUpdate = c.req.param('adminId');
    const updates = await c.req.json();
    
    if (!adminIdToUpdate) {
      return c.json({ error: 'Admin ID required' }, 400);
    }

    const updatedAdmin = await updateAdminDetails(requestingAdmin, adminIdToUpdate, updates);
    
    return c.json({ 
      success: true, 
      admin: updatedAdmin,
      message: 'Admin details updated successfully' 
    });
  } catch (error) {
    console.error('Error updating admin details:', error);
    return c.json({ 
      error: error.message || 'Failed to update admin details'
    }, error.message?.includes('Unauthorized') || error.message?.includes('Forbidden') ? 403 : 500);
  }
});

app.post('/make-server-a5af6191/verify-email', async (c) => {
  try {
    const { email } = await c.req.json();
    
    if (!email) {
      return c.json({ error: 'Email required' }, 400);
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return c.json({ 
        valid: false, 
        message: 'Invalid email format' 
      });
    }

    const disposableDomains = [
      'tempmail.com', '10minutemail.com', 'guerrillamail.com', 'mailinator.com',
      'throwaway.email', 'maildrop.cc', 'temp-mail.org', 'getnada.com'
    ];
    
    const domain = email.split('@')[1]?.toLowerCase();
    if (disposableDomains.includes(domain)) {
      return c.json({ 
        valid: false, 
        message: 'Disposable email addresses are not allowed' 
      });
    }

    const commonTypos = {
      'gmial.com': 'gmail.com',
      'gmai.com': 'gmail.com',
      'yahooo.com': 'yahoo.com',
      'outlok.com': 'outlook.com',
      'hotmial.com': 'hotmail.com'
    };
    
    if (commonTypos[domain]) {
      return c.json({ 
        valid: false, 
        suggestion: email.split('@')[0] + '@' + commonTypos[domain],
        message: `Did you mean ${email.split('@')[0]}@${commonTypos[domain]}?` 
      });
    }

    return c.json({ 
      valid: true, 
      message: 'Email appears to be legitimate' 
    });
  } catch (error) {
    console.error('Email verification error:', error);
    return c.json({ error: 'Failed to verify email' }, 500);
  }
});

app.get('/make-server-a5af6191/admin/audit-logs', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Access token required' }, 401);
    }

    let requestingAdmin;
    try {
      requestingAdmin = await requireAdmin(accessToken, AdminRole.EDITOR);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Editor access required' }, 403);
    }
    
    const limit = parseInt(c.req.query('limit') || '100');
    
    const auditLogs = await getAuditLogs(requestingAdmin, limit);
    
    return c.json({ success: true, logs: auditLogs });
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    return c.json({ 
      error: error.message || 'Failed to fetch audit logs'
    }, error.message?.includes('Unauthorized') || error.message?.includes('Forbidden') ? 403 : 500);
  }
});

app.delete('/make-server-a5af6191/admin/audit-logs/:logId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Access token required' }, 401);
    }

    let requestingAdmin;
    try {
      requestingAdmin = await requireAdmin(accessToken, AdminRole.SUPER_ADMIN);
    } catch (authError) {
      console.error('Admin authentication failed:', authError);
      return c.json({ error: 'Super admin access required' }, 403);
    }
    
    const logId = c.req.param('logId');
    
    if (!logId) {
      return c.json({ error: 'Log ID is required' }, 400);
    }
    
    await kv.del(`audit:${logId}`);
    
    await createAuditLog(
      requestingAdmin,
      'delete_audit_log',
      'audit_log',
      logId,
      {
        deletedBy: requestingAdmin.email,
        deletedAt: new Date().toISOString()
      }
    );
    
    console.log(`Audit log ${logId} deleted by ${requestingAdmin.email}`);
    
    return c.json({ success: true, message: 'Audit log deleted successfully' });
  } catch (error) {
    console.error('Error deleting audit log:', error);
    return c.json({ 
      error: error.message || 'Failed to delete audit log'
    }, 500);
  }
});

app.get('/make-server-a5af6191/admin/check-exists', async (c) => {
  try {
    const existingAdmins = await kv.getByPrefix('admin:');
    return c.json({ exists: existingAdmins.length > 0 });
  } catch (error) {
    console.error('Error checking admin existence:', error);
    return c.json({ exists: false });
  }
});

app.post('/make-server-a5af6191/admin/init-super-admin', async (c) => {
  try {
    const { userId, email, name } = await c.req.json();
    
    if (!userId || !email || !name) {
      return c.json({ error: 'User ID, email, and name are required' }, 400);
    }

    const existingAdmins = await kv.getByPrefix('admin:');
    const superAdmins = existingAdmins.filter(admin => admin.role === AdminRole.SUPER_ADMIN);
    
    if (superAdmins.length > 0) {
      return c.json({ error: 'Super admin already exists' }, 400);
    }

    const superAdmin = {
      id: userId,
      email,
      name,
      role: AdminRole.SUPER_ADMIN,
      createdAt: new Date().toISOString(),
      createdBy: 'system'
    };

    await kv.set(`admin:${userId}`, superAdmin);
    
    console.log(`Super admin initialized: ${email}`);
    
    return c.json({ 
      success: true, 
      message: 'Super admin initialized successfully',
      admin: {
        id: superAdmin.id,
        email: superAdmin.email,
        name: superAdmin.name,
        role: superAdmin.role
      }
    });
  } catch (error) {
    console.error('Error initializing super admin:', error);
    return c.json({ error: 'Failed to initialize super admin' }, 500);
  }
});

// Health check endpoint (no auth required)
app.get('/make-server-a5af6191/health', (c) => {
  return c.json({ 
    status: 'ok', 
    service: 'Pillars Ministry Backend',
    timestamp: new Date().toISOString()
  });
});

// Initialize admin system on startup
console.log('🚀 Pillars Ministry backend server starting...');
await initializeDatabase();
await initializeDefaultAdmin();
console.log('✅ Server initialization complete');

Deno.serve(app.fetch);
