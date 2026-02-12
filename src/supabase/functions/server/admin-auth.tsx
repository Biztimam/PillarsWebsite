import { createClient } from 'npm:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';

/*
═══════════════════════════════════════════════════════════════════════════════
  POSTGRESQL MIGRATION GUIDE - ADMIN AUTH MODULE
═══════════════════════════════════════════════════════════════════════════════

This file manages admin authentication, authorization, and audit logging using 
KV store. When migrating to PostgreSQL, this entire file will transition to use
proper relational tables instead of key-value pairs.

TABLES NEEDED FOR MIGRATION:
─────────────────────────────────────────────────────────────────────────────

1. admins table (for admin user management)
   CREATE TABLE admins (
     id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
     email TEXT NOT NULL UNIQUE,
     name TEXT NOT NULL,
     role TEXT NOT NULL CHECK (role IN ('super_admin', 'editor', 'moderator')),
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     created_by UUID REFERENCES admins(id),
     last_login TIMESTAMPTZ,
     password TEXT, -- For development only, remove in production
     CONSTRAINT valid_role CHECK (role IN ('super_admin', 'editor', 'moderator'))
   );

   -- Index for performance
   CREATE INDEX idx_admins_role ON admins(role);
   CREATE INDEX idx_admins_email ON admins(email);

   -- RLS Policies
   ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
   
   -- Only authenticated admins can view admin records
   CREATE POLICY "Admins can view all admins"
     ON admins FOR SELECT
     TO authenticated
     USING (
       EXISTS (
         SELECT 1 FROM admins 
         WHERE id = auth.uid()
       )
     );
   
   -- Only super admins can insert/update/delete
   CREATE POLICY "Super admins can manage admins"
     ON admins FOR ALL
     TO authenticated
     USING (
       EXISTS (
         SELECT 1 FROM admins 
         WHERE id = auth.uid() 
         AND role = 'super_admin'
       )
     );

2. audit_logs table (for tracking admin actions)
   CREATE TABLE audit_logs (
     id TEXT PRIMARY KEY,
     admin_id UUID NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
     admin_email TEXT NOT NULL,
     action TEXT NOT NULL,
     target_type TEXT NOT NULL,
     target_id TEXT NOT NULL,
     timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     details JSONB,
     ip_address TEXT,
     CONSTRAINT valid_action CHECK (length(action) > 0),
     CONSTRAINT valid_target_type CHECK (length(target_type) > 0)
   );

   -- Indexes for audit log queries
   CREATE INDEX idx_audit_logs_admin_id ON audit_logs(admin_id);
   CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
   CREATE INDEX idx_audit_logs_action ON audit_logs(action);
   CREATE INDEX idx_audit_logs_target ON audit_logs(target_type, target_id);

   -- RLS Policies
   ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
   
   -- Editors and above can view audit logs
   CREATE POLICY "Editors can view audit logs"
     ON audit_logs FOR SELECT
     TO authenticated
     USING (
       EXISTS (
         SELECT 1 FROM admins 
         WHERE id = auth.uid() 
         AND role IN ('super_admin', 'editor')
       )
     );
   
   -- Only authenticated admins can insert audit logs
   CREATE POLICY "Admins can create audit logs"
     ON audit_logs FOR INSERT
     TO authenticated
     WITH CHECK (
       EXISTS (
         SELECT 1 FROM admins 
         WHERE id = auth.uid()
       )
     );

KV STORE PATTERNS USED IN THIS FILE:
─────────────────────────────────────────────────────────────────────────────
Pattern: admin:{userId}      → Stores admin records
Pattern: audit:{logId}       → Stores audit log entries

MIGRATION EXAMPLES:
─────────────────────────────────────────────────────────────────────────────
See inline comments throughout this file marked with:
  // ============ KV STORE APPROACH (CURRENT) ============
  // ============ POSTGRESQL MIGRATION (FUTURE) ============

Each KV operation has a PostgreSQL equivalent commented below it.

DEPLOYMENT NOTES:
─────────────────────────────────────────────────────────────────────────────
1. Current: Uses KV store with pattern-based keys
2. Deploy: Run `supabase functions deploy server --no-verify-jwt`
3. Migration: When ready to migrate to PostgreSQL:
   a. Create the tables above in Supabase SQL Editor
   b. Migrate existing KV data to tables
   c. Replace KV operations with SQL queries throughout this file
   d. Remove kv import and update all functions

═══════════════════════════════════════════════════════════════════════════════
*/

// Initialize Supabase client for admin auth
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

// Admin roles
export enum AdminRole {
  SUPER_ADMIN = 'super_admin',
  EDITOR = 'editor',
  MODERATOR = 'moderator'
}

// Admin interface
export interface Admin {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  createdAt: string;
  lastLogin?: string;
  createdBy?: string;
  password?: string; // Store password for super admin access (NOT RECOMMENDED for production)
}

// Audit log interface
export interface AuditLog {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  timestamp: string;
  details?: any;
  ipAddress?: string;
}

// Helper function to verify if user is admin
export async function verifyAdmin(accessToken: string): Promise<Admin | null> {
  try {
    // Validate token format
    if (!accessToken || accessToken.trim() === '' || accessToken === 'undefined' || accessToken === 'null') {
      console.log('Invalid or missing access token');
      return null;
    }

    // Get user from token
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (error || !user) {
      console.log('Token verification failed:', error?.message || 'No user found');
      return null;
    }

    // Check if user exists in admins table (KV store)
    try {
      // ============ KV STORE APPROACH (CURRENT) ============
      const admin = await kv.get(`admin:${user.id}`);
      
      /*
      ============ POSTGRESQL MIGRATION (FUTURE) ============
      const { data: admin, error: adminError } = await supabase
        .from('admins')
        .select('*')
        .eq('id', user.id)
        .single();
      
      if (adminError || !admin) {
        console.log(`User ${user.email} is not an admin`);
        return null;
      }
      */
      
      if (!admin) {
        console.log(`User ${user.email} is not an admin`);
        return null;
      }

      // ============ KV STORE APPROACH (CURRENT) ============
      // Update last login
      admin.lastLogin = new Date().toISOString();
      await kv.set(`admin:${user.id}`, admin);
      
      /*
      ============ POSTGRESQL MIGRATION (FUTURE) ============
      await supabase
        .from('admins')
        .update({ last_login: new Date().toISOString() })
        .eq('id', user.id);
      */

      console.log(`Admin verified: ${admin.email} (${admin.role})`);
      return admin;
    } catch (kvError) {
      console.error('Error checking admin status:', kvError);
      return null;
    }
  } catch (error) {
    console.error('Admin verification error:', error);
    return null;
  }
}

// Check if admin has required role permission
export function hasPermission(admin: Admin, requiredRole: AdminRole): boolean {
  const roleHierarchy = {
    [AdminRole.SUPER_ADMIN]: 3,
    [AdminRole.EDITOR]: 2,
    [AdminRole.MODERATOR]: 1
  };

  return roleHierarchy[admin.role] >= roleHierarchy[requiredRole];
}

// Create audit log entry
export async function createAuditLog(
  admin: Admin,
  action: string,
  targetType: string,
  targetId: string,
  details?: any,
  ipAddress?: string
): Promise<void> {
  try {
    const auditLog: AuditLog = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      adminId: admin.id,
      adminEmail: admin.email,
      action,
      targetType,
      targetId,
      timestamp: new Date().toISOString(),
      details,
      ipAddress
    };

    // ============ KV STORE APPROACH (CURRENT) ============
    await kv.set(`audit:${auditLog.id}`, auditLog);
    
    /*
    ============ POSTGRESQL MIGRATION (FUTURE) ============
    await supabase
      .from('audit_logs')
      .insert({
        id: auditLog.id,
        admin_id: auditLog.adminId,
        admin_email: auditLog.adminEmail,
        action: auditLog.action,
        target_type: auditLog.targetType,
        target_id: auditLog.targetId,
        timestamp: auditLog.timestamp,
        details: auditLog.details,
        ip_address: auditLog.ipAddress
      });
    */
    
    console.log(`Audit log created: ${admin.email} - ${action} on ${targetType}:${targetId}`);
  } catch (error) {
    console.error('Failed to create audit log:', error);
    // Don't throw - audit logging shouldn't break the main operation
  }
}

// Initialize default super admin (call this on server startup)
export async function initializeDefaultAdmin(): Promise<void> {
  try {
    // ============ KV STORE FIX (Using Auth as source of truth) ============
    // Check if any super admin exists using Supabase Auth directly
    // This avoids kv.getByPrefix which can be unstable with large datasets or connection issues
    const { data: { users }, error } = await supabase.auth.admin.listUsers({
      page: 1,
      perPage: 1000
    });
    
    if (error) {
      console.error('Error listing users for admin check:', error);
      return;
    }

    const superAdmins = users.filter(user => user.user_metadata?.role === AdminRole.SUPER_ADMIN);
    
    /*
    ============ POSTGRESQL MIGRATION (FUTURE) ============
    const { data: superAdmins, error } = await supabase
      .from('admins')
      .select('*')
      .eq('role', 'super_admin');
    
    if (error) {
      console.error('Error checking for super admins:', error);
      return;
    }
    */

    if (superAdmins.length === 0) {
      console.log('No super admin found. Please create a super admin manually.');
      console.log('To create the first super admin:');
      console.log('1. Register a user account in your Supabase Auth');
      console.log('2. Get the user ID from Supabase Auth dashboard');
      console.log('3. Run this in your Supabase SQL editor:');
      console.log(`
INSERT INTO your KV store or use the admin creation endpoint with the user ID:
{
  "id": "your-user-id-from-auth",
  "email": "admin@pillarsministry.com",
  "name": "Super Admin",
  "role": "super_admin",
  "createdAt": "${new Date().toISOString()}"
}
      `);
    } else {
      console.log(`Found ${superAdmins.length} super admin(s)`);
    }
  } catch (error) {
    console.error('Error checking for default admin:', error);
  }
}

// Middleware to require admin authentication
export async function requireAdmin(accessToken: string, requiredRole: AdminRole = AdminRole.MODERATOR) {
  const admin = await verifyAdmin(accessToken);
  
  if (!admin) {
    throw new Error('Unauthorized: Admin access required');
  }

  if (!hasPermission(admin, requiredRole)) {
    throw new Error(`Forbidden: ${requiredRole} role required`);
  }

  return admin;
}

// Create new admin (super admin only)
export async function createAdmin(
  creatorAdmin: Admin,
  newAdminData: {
    email: string;
    name: string;
    role: AdminRole;
    password?: string;
  }
): Promise<Admin> {
  // Check permissions
  if (!hasPermission(creatorAdmin, AdminRole.SUPER_ADMIN)) {
    throw new Error('Only super admins can create new admins');
  }

  // Use provided password or generate one
  const password = newAdminData.password || generateTemporaryPassword();

  // Create user in Supabase Auth
  const { data, error } = await supabase.auth.admin.createUser({
    email: newAdminData.email,
    password: password,
    user_metadata: { 
      name: newAdminData.name,
      role: newAdminData.role 
    },
    email_confirm: true // Auto-confirm since email server might not be configured
  });

  if (error || !data.user) {
    console.error('Failed to create user in Supabase Auth:', error);
    throw new Error(`Failed to create admin user: ${error?.message}`);
  }

  // Create admin record in KV store
  const newAdmin: Admin = {
    id: data.user.id,
    email: newAdminData.email,
    name: newAdminData.name,
    role: newAdminData.role,
    createdAt: new Date().toISOString(),
    createdBy: creatorAdmin.id,
    password: password // Store password for super admin access (SECURITY WARNING: Not recommended for production)
  };

  // ============ KV STORE APPROACH (CURRENT) ============
  await kv.set(`admin:${newAdmin.id}`, newAdmin);
  
  /*
  ============ POSTGRESQL MIGRATION (FUTURE) ============
  const { error: insertError } = await supabase
    .from('admins')
    .insert({
      id: newAdmin.id,
      email: newAdmin.email,
      name: newAdmin.name,
      role: newAdmin.role,
      created_at: newAdmin.createdAt,
      created_by: newAdmin.createdBy,
      password: newAdmin.password
    });
  
  if (insertError) {
    throw new Error(`Failed to create admin record: ${insertError.message}`);
  }
  */

  // Create audit log
  await createAuditLog(
    creatorAdmin,
    'create_admin',
    'admin',
    newAdmin.id,
    { email: newAdmin.email, role: newAdmin.role }
  );

  console.log(`New admin created: ${newAdmin.email} (${newAdmin.role}) by ${creatorAdmin.email}`);
  return newAdmin;
}

// Update admin role (super admin only)
export async function updateAdminRole(
  requestingAdmin: Admin,
  adminIdToUpdate: string,
  newRole: AdminRole
): Promise<void> {
  if (!hasPermission(requestingAdmin, AdminRole.SUPER_ADMIN)) {
    throw new Error('Only super admins can update admin roles');
  }

  // Prevent changing own role
  if (requestingAdmin.id === adminIdToUpdate) {
    throw new Error('Cannot change your own role');
  }

  // ============ KV STORE APPROACH (CURRENT) ============
  // Get admin to update
  const adminToUpdate = await kv.get(`admin:${adminIdToUpdate}`);
  if (!adminToUpdate) {
    throw new Error('Admin not found');
  }

  // Update role
  adminToUpdate.role = newRole;
  await kv.set(`admin:${adminIdToUpdate}`, adminToUpdate);
  
  /*
  ============ POSTGRESQL MIGRATION (FUTURE) ============
  const { error: updateError } = await supabase
    .from('admins')
    .update({ role: newRole })
    .eq('id', adminIdToUpdate);
  
  if (updateError) {
    throw new Error(`Failed to update admin role: ${updateError.message}`);
  }
  
  // Refetch to get updated data for audit log
  const { data: adminToUpdate } = await supabase
    .from('admins')
    .select('*')
    .eq('id', adminIdToUpdate)
    .single();
  */

  // Create audit log
  await createAuditLog(
    requestingAdmin,
    'update_admin_role',
    'admin',
    adminIdToUpdate,
    { email: adminToUpdate.email, oldRole: adminToUpdate.role, newRole }
  );

  console.log(`Admin role updated: ${adminToUpdate.email} from ${adminToUpdate.role} to ${newRole} by ${requestingAdmin.email}`);
}

// Generate temporary password for new admins
function generateTemporaryPassword(): string {
  return Math.random().toString(36).slice(-10) + Math.random().toString(36).slice(-10);
}

// Get all admins (super admin only)
export async function getAllAdmins(requestingAdmin: Admin): Promise<Admin[]> {
  if (!hasPermission(requestingAdmin, AdminRole.SUPER_ADMIN)) {
    throw new Error('Only super admins can view all admins');
  }

  // ============ KV STORE APPROACH (CURRENT) ============
  const admins = await kv.getByPrefix('admin:');
  return admins.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  
  /*
  ============ POSTGRESQL MIGRATION (FUTURE) ============
  const { data: admins, error } = await supabase
    .from('admins')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) {
    throw new Error(`Failed to fetch admins: ${error.message}`);
  }
  
  return admins || [];
  */
}

// Get specific admin details (super admin only)
export async function getAdminDetails(requestingAdmin: Admin, adminId: string): Promise<Admin> {
  if (!hasPermission(requestingAdmin, AdminRole.SUPER_ADMIN)) {
    throw new Error('Only super admins can view admin details');
  }

  // ============ KV STORE APPROACH (CURRENT) ============
  const admin = await kv.get(`admin:${adminId}`);
  if (!admin) {
    throw new Error('Admin not found');
  }

  return admin;
  
  /*
  ============ POSTGRESQL MIGRATION (FUTURE) ============
  const { data: admin, error } = await supabase
    .from('admins')
    .select('*')
    .eq('id', adminId)
    .single();
  
  if (error || !admin) {
    throw new Error('Admin not found');
  }
  
  return admin;
  */
}

// Update admin details (super admin only)
export async function updateAdminDetails(
  requestingAdmin: Admin,
  adminIdToUpdate: string,
  updates: {
    email?: string;
    name?: string;
    password?: string;
    role?: AdminRole;
  }
): Promise<Admin> {
  if (!hasPermission(requestingAdmin, AdminRole.SUPER_ADMIN)) {
    throw new Error('Only super admins can update admin details');
  }

  // Prevent changing own role
  if (requestingAdmin.id === adminIdToUpdate && updates.role) {
    throw new Error('Cannot change your own role');
  }

  // ============ KV STORE APPROACH (CURRENT) ============
  // Get admin to update
  const adminToUpdate = await kv.get(`admin:${adminIdToUpdate}`);
  if (!adminToUpdate) {
    throw new Error('Admin not found');
  }
  
  /*
  ============ POSTGRESQL MIGRATION (FUTURE) ============
  const { data: adminToUpdate, error: fetchError } = await supabase
    .from('admins')
    .select('*')
    .eq('id', adminIdToUpdate)
    .single();
  
  if (fetchError || !adminToUpdate) {
    throw new Error('Admin not found');
  }
  */

  const oldData = { ...adminToUpdate };

  // Update fields
  if (updates.name) {
    adminToUpdate.name = updates.name;
  }
  
  if (updates.role) {
    adminToUpdate.role = updates.role;
  }

  // Update password if provided
  if (updates.password) {
    // Update in Supabase Auth
    try {
      await supabase.auth.admin.updateUserById(adminIdToUpdate, {
        password: updates.password
      });
      adminToUpdate.password = updates.password;
    } catch (error) {
      console.error('Failed to update password in Supabase Auth:', error);
      throw new Error(`Failed to update password: ${error.message}`);
    }
  }

  // Update email if provided
  if (updates.email && updates.email !== adminToUpdate.email) {
    // Update in Supabase Auth
    try {
      await supabase.auth.admin.updateUserById(adminIdToUpdate, {
        email: updates.email,
        email_confirm: true
      });
      adminToUpdate.email = updates.email;
    } catch (error) {
      console.error('Failed to update email in Supabase Auth:', error);
      throw new Error(`Failed to update email: ${error.message}`);
    }
  }

  // ============ KV STORE APPROACH (CURRENT) ============
  // Save updated admin
  await kv.set(`admin:${adminIdToUpdate}`, adminToUpdate);
  
  /*
  ============ POSTGRESQL MIGRATION (FUTURE) ============
  const { error: updateError } = await supabase
    .from('admins')
    .update({
      name: updates.name || adminToUpdate.name,
      email: updates.email || adminToUpdate.email,
      role: updates.role || adminToUpdate.role,
      password: updates.password || adminToUpdate.password
    })
    .eq('id', adminIdToUpdate);
  
  if (updateError) {
    throw new Error(`Failed to update admin: ${updateError.message}`);
  }
  */

  // Create audit log
  await createAuditLog(
    requestingAdmin,
    'update_admin',
    'admin',
    adminIdToUpdate,
    { oldData, newData: updates }
  );

  console.log(`Admin updated: ${adminToUpdate.email} by ${requestingAdmin.email}`);
  return adminToUpdate;
}

// Delete admin (super admin only)
export async function deleteAdmin(
  requestingAdmin: Admin,
  adminIdToDelete: string
): Promise<void> {
  if (!hasPermission(requestingAdmin, AdminRole.SUPER_ADMIN)) {
    throw new Error('Only super admins can delete admins');
  }

  // Prevent self-deletion
  if (requestingAdmin.id === adminIdToDelete) {
    throw new Error('Cannot delete your own admin account');
  }

  // ============ KV STORE APPROACH (CURRENT) ============
  // Get admin to delete
  const adminToDelete = await kv.get(`admin:${adminIdToDelete}`);
  if (!adminToDelete) {
    throw new Error('Admin not found');
  }

  // Delete from KV store
  await kv.del(`admin:${adminIdToDelete}`);
  
  /*
  ============ POSTGRESQL MIGRATION (FUTURE) ============
  // Get admin to delete for audit logging
  const { data: adminToDelete, error: fetchError } = await supabase
    .from('admins')
    .select('*')
    .eq('id', adminIdToDelete)
    .single();
  
  if (fetchError || !adminToDelete) {
    throw new Error('Admin not found');
  }
  
  // Delete from PostgreSQL
  const { error: deleteError } = await supabase
    .from('admins')
    .delete()
    .eq('id', adminIdToDelete);
  
  if (deleteError) {
    throw new Error(`Failed to delete admin: ${deleteError.message}`);
  }
  */

  // Delete from Supabase Auth
  try {
    await supabase.auth.admin.deleteUser(adminIdToDelete);
  } catch (error) {
    console.error('Failed to delete user from Supabase Auth:', error);
    // Continue anyway - KV store deletion is more important
  }

  // Create audit log
  await createAuditLog(
    requestingAdmin,
    'delete_admin',
    'admin',
    adminIdToDelete,
    { email: adminToDelete.email, role: adminToDelete.role }
  );

  console.log(`Admin deleted: ${adminToDelete.email} by ${requestingAdmin.email}`);
}

// Get audit logs (admin only)
export async function getAuditLogs(
  requestingAdmin: Admin,
  limit: number = 100
): Promise<AuditLog[]> {
  if (!hasPermission(requestingAdmin, AdminRole.EDITOR)) {
    throw new Error('Editor role required to view audit logs');
  }

  // ============ KV STORE APPROACH (CURRENT) ============
  const logs = await kv.getByPrefix('audit:');
  
  // Sort by timestamp (newest first) and limit
  const sortedLogs = logs
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);

  return sortedLogs;
  
  /*
  ============ POSTGRESQL MIGRATION (FUTURE) ============
  const { data: logs, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('timestamp', { ascending: false })
    .limit(limit);
  
  if (error) {
    throw new Error(`Failed to fetch audit logs: ${error.message}`);
  }
  
  return logs || [];
  */
}