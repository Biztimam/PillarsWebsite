import { useState, useEffect } from 'react';
import { useAdminAuth } from '../../utils/adminAuth';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { CleanupInvalidTeachings } from './CleanupInvalidTeachings';
import { toast } from 'sonner@2.0.3';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Alert, AlertDescription } from '../ui/alert';
import { Badge } from '../ui/badge';
import { 
  User, 
  Calendar, 
  Shield, 
  Trash2, 
  Plus, 
  Loader2, 
  AlertTriangle,
  Eye,
  EyeOff,
  Mail,
  Activity,
  XCircle
} from 'lucide-react';
import { ConfirmationModal } from '../ui/confirmation-modal';
import { CustomPagination } from '../ui/custom-pagination';

interface Admin {
  id: string;
  email: string;
  name: string;
  role: 'super_admin' | 'editor' | 'moderator';
  createdAt: string;
  lastLogin?: string;
  createdBy?: string;
}

interface AdminManagementProps {
  onBack?: () => void;
}

export function AdminManagement({ onBack }: AdminManagementProps) {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailValidation, setEmailValidation] = useState<{valid: boolean; message: string; suggestion?: string} | null>(null);
  const [viewingAdmin, setViewingAdmin] = useState<Admin | null>(null);
  const [editingDetails, setEditingDetails] = useState(false);
  const [editFormData, setEditFormData] = useState({
    email: '',
    name: '',
    password: '',
    role: 'moderator' as 'super_admin' | 'editor' | 'moderator'
  });
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  
  // Confirmation Modal State
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    adminId: string | null;
    adminEmail: string | null;
  }>({
    isOpen: false,
    adminId: null,
    adminEmail: null
  });
  const [isDeleting, setIsDeleting] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  
  const [newAdmin, setNewAdmin] = useState({
    email: '',
    name: '',
    password: '',
    role: 'moderator' as 'super_admin' | 'editor' | 'moderator'
  });
  
  const [editingAdmin, setEditingAdmin] = useState<Admin | null>(null);
  const [newRole, setNewRole] = useState<'super_admin' | 'editor' | 'moderator'>('moderator');

  const { getAccessToken, hasRole, admin: currentAdmin } = useAdminAuth();

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    try {
      setLoading(true);
      const token = await getAccessToken();
      
      if (!token) {
        setError('Authentication required');
        return;
      }

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/list`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAdmins(data.admins);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to load admins');
      }
    } catch (error) {
      console.error('Error loading admins:', error);
      setError('Failed to load admins');
    } finally {
      setLoading(false);
    }
  };

  const createAdmin = async () => {
    if (!newAdmin.email || !newAdmin.name || !newAdmin.role || !newAdmin.password) {
      setError('All fields including password are required');
      return;
    }

    if (newAdmin.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    try {
      setCreating(true);
      setError('');
      const token = await getAccessToken();
      
      if (!token) {
        setError('Authentication required');
        return;
      }

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/create`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newAdmin)
      });

      if (response.ok) {
        const data = await response.json();
        setSuccess(`Admin created successfully: ${data.admin.email}. Password: ${newAdmin.password}`);
        setNewAdmin({ email: '', name: '', password: '', role: 'moderator' });
        setShowCreateForm(false);
        await loadAdmins();
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to create admin');
      }
    } catch (error) {
      console.error('Error creating admin:', error);
      setError('Failed to create admin');
    } finally {
      setCreating(false);
    }
  };

  const updateAdminRole = async (adminId: string, newRole: 'super_admin' | 'editor' | 'moderator') => {
    try {
      const token = await getAccessToken();
      
      if (!token) {
        setError('Authentication required');
        return;
      }

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/${adminId}/role`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ role: newRole })
      });

      if (response.ok) {
        setSuccess('Admin role updated successfully');
        setEditingAdmin(null);
        await loadAdmins();
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to update admin role');
      }
    } catch (error) {
      console.error('Error updating admin role:', error);
      setError('Failed to update admin role');
    }
  };

  const initiateDelete = (adminId: string, adminEmail: string) => {
    setDeleteConfirmation({
      isOpen: true,
      adminId,
      adminEmail
    });
  };

  const performDelete = async () => {
    const { adminId, adminEmail } = deleteConfirmation;
    if (!adminId || !adminEmail) return;

    setIsDeleting(true);

    try {
      const token = await getAccessToken();
      
      if (!token) {
        setError('Authentication required');
        return;
      }

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/${adminId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setSuccess(`Admin ${adminEmail} deleted successfully`);
        await loadAdmins();
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to delete admin');
      }
    } catch (error) {
      console.error('Error deleting admin:', error);
      setError('Failed to delete admin');
    } finally {
      setIsDeleting(false);
      setDeleteConfirmation({ isOpen: false, adminId: null, adminEmail: null });
    }
  };

  // Email validation function
  const validateEmail = (email: string) => {
    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (!email) {
      setEmailValidation(null);
      return false;
    }
    
    if (!emailRegex.test(email)) {
      setEmailValidation({
        valid: false,
        message: 'Invalid email format'
      });
      return false;
    }
    
    // Check for common typos in domain
    const domain = email.split('@')[1];
    const commonDomains = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'pillarsministry.com'];
    const similarDomains = {
      'gmial.com': 'gmail.com',
      'gmai.com': 'gmail.com',
      'yahooo.com': 'yahoo.com',
      'outlok.com': 'outlook.com',
      'hotmial.com': 'hotmail.com'
    } as Record<string, string>;
    
    if (similarDomains[domain]) {
      setEmailValidation({
        valid: false,
        message: `Did you mean ${email.split('@')[0]}@${similarDomains[domain]}?`,
        suggestion: `${email.split('@')[0]}@${similarDomains[domain]}`
      });
      return false;
    }
    
    setEmailValidation({
      valid: true,
      message: 'Email format is valid'
    });
    return true;
  };

  // Handle email change with validation
  const handleEmailChange = (email: string) => {
    setNewAdmin(prev => ({ ...prev, email }));
    validateEmail(email);
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'super_admin': return 'bg-red-100 text-red-800';
      case 'editor': return 'bg-blue-100 text-blue-800';
      case 'moderator': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatRole = (role: string) => {
    return role.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  // Pagination calculations
  const totalPages = Math.ceil(admins.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedAdmins = admins.slice(startIndex, endIndex);

  // Check if current user can manage admins
  if (!hasRole('super_admin')) {
    return (
      <div className="p-6">
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            You need super admin privileges to manage administrators.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Admin Management</h2>
          <p className="text-gray-600">Manage administrator accounts and permissions</p>
        </div>
        {onBack && (
          <Button variant="outline" onClick={onBack}>
            Back to Dashboard
          </Button>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-200 bg-green-50">
          <AlertDescription className="text-green-800">{success}</AlertDescription>
        </Alert>
      )}

      {/* Create Admin Form */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Create New Admin</CardTitle>
            <Button
              onClick={() => setShowCreateForm(!showCreateForm)}
              size="sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Admin
            </Button>
          </div>
        </CardHeader>
        {showCreateForm && (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={newAdmin.email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  placeholder="admin@pillarsministry.com"
                  disabled={creating}
                />
                {emailValidation && (
                  <p className={`text-xs ${emailValidation.valid ? 'text-green-500' : 'text-red-500'} mt-1`}>
                    {emailValidation.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={newAdmin.name}
                  onChange={(e) => setNewAdmin(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Admin Name"
                  disabled={creating}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="password">Password (min. 8 characters)</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={newAdmin.password}
                  onChange={(e) => setNewAdmin(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="Enter secure password"
                  disabled={creating}
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4 text-gray-500" />
                  ) : (
                    <Eye className="w-4 h-4 text-gray-500" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                The admin will use this password to log in. Make sure to share it securely.
              </p>
            </div>
            <div>
              <Label htmlFor="role">Role</Label>
              <Select
                value={newAdmin.role}
                onValueChange={(value: 'super_admin' | 'editor' | 'moderator') => 
                  setNewAdmin(prev => ({ ...prev, role: value }))
                }
                disabled={creating}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="moderator">Moderator - Basic access</SelectItem>
                  <SelectItem value="editor">Editor - Content management</SelectItem>
                  <SelectItem value="super_admin">Super Admin - Full access</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex space-x-2">
              <Button onClick={createAdmin} disabled={creating}>
                {creating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Admin'
                )}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setShowCreateForm(false)}
                disabled={creating}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Admins List */}
      <Card>
        <CardHeader>
          <CardTitle>Current Administrators</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin mr-2" />
              Loading administrators...
            </div>
          ) : (
            <div className="space-y-4">
              {paginatedAdmins.map((admin) => (
                <div
                  key={admin.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-medium">{admin.name}</span>
                        <Badge className={getRoleBadgeColor(admin.role)}>
                          {formatRole(admin.role)}
                        </Badge>
                        {admin.id === currentAdmin?.id && (
                          <Badge variant="outline">You</Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-600">{admin.email}</p>
                      <div className="flex items-center space-x-4 text-xs text-gray-500 mt-1">
                        <div className="flex items-center">
                          <Calendar className="w-3 h-3 mr-1" />
                          Created: {new Date(admin.createdAt).toLocaleDateString()}
                        </div>
                        {admin.lastLogin && (
                          <div className="flex items-center">
                            <Shield className="w-3 h-3 mr-1" />
                            Last login: {new Date(admin.lastLogin).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {editingAdmin?.id === admin.id ? (
                      <>
                        <Select
                          value={newRole}
                          onValueChange={(value: 'super_admin' | 'editor' | 'moderator') => setNewRole(value)}
                        >
                          <SelectTrigger className="w-40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="moderator">Moderator</SelectItem>
                            <SelectItem value="editor">Editor</SelectItem>
                            <SelectItem value="super_admin">Super Admin</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          size="sm"
                          onClick={() => updateAdminRole(admin.id, newRole)}
                        >
                          Save
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingAdmin(null)}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <>
                        {/* View Details Button */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setViewingAdmin(admin)}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View Details
                        </Button>
                        
                        {admin.id !== currentAdmin?.id && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingAdmin(admin);
                                setNewRole(admin.role);
                              }}
                            >
                              Edit Role
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => initiateDelete(admin.id, admin.email)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
              
              <CustomPagination
                currentPage={currentPage}
                totalItems={admins.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={setItemsPerPage}
                pageSizeOptions={[10, 20, 50, 100]}
              />

              {admins.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No administrators found
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cleanup Invalid Teachings Utility - Only for Super Admins */}
      <CleanupInvalidTeachings />

      {/* Admin Details Modal */}
      {viewingAdmin && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <CardTitle>Administrator Details</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewingAdmin(null)}
                >
                  <XCircle className="w-5 h-5" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Admin Header */}
              <div className="flex items-center space-x-4 pb-4 border-b">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                  <User className="w-8 h-8 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold">{viewingAdmin.name}</h3>
                  <Badge className={getRoleBadgeColor(viewingAdmin.role)}>
                    {formatRole(viewingAdmin.role)}
                  </Badge>
                </div>
              </div>

              {/* Admin Information */}
              <div className="space-y-4">
                <div>
                  <Label className="text-gray-500 text-sm">Email Address</Label>
                  <div className="flex items-center space-x-2 mt-1">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-900">{viewingAdmin.email}</span>
                  </div>
                </div>

                <div>
                  <Label className="text-gray-500 text-sm">Admin ID</Label>
                  <div className="flex items-center space-x-2 mt-1">
                    <Shield className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-900 font-mono text-sm">{viewingAdmin.id}</span>
                  </div>
                </div>

                <div>
                  <Label className="text-gray-500 text-sm">Account Created</Label>
                  <div className="flex items-center space-x-2 mt-1">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-900">
                      {new Date(viewingAdmin.createdAt).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  </div>
                </div>

                {viewingAdmin.lastLogin && (
                  <div>
                    <Label className="text-gray-500 text-sm">Last Login</Label>
                    <div className="flex items-center space-x-2 mt-1">
                      <Activity className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-900">
                        {new Date(viewingAdmin.lastLogin).toLocaleDateString('en-US', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <Label className="text-gray-500 text-sm">Password</Label>
                  <Alert className="mt-2">
                    <Shield className="h-4 w-4" />
                    <AlertDescription>
                      For security reasons, passwords cannot be retrieved. If the admin has forgotten their password, you can delete this account and create a new one with a new password, or implement a password reset feature.
                    </AlertDescription>
                  </Alert>
                </div>
              </div>

              {/* Admin Actions */}
              <div className="pt-4 border-t space-y-3">
                <h4 className="font-semibold text-gray-900">Admin Actions</h4>
                
                {viewingAdmin.id !== currentAdmin?.id && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">Change Role</p>
                        <p className="text-sm text-gray-600">Modify this administrator's permissions</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingAdmin(viewingAdmin);
                          setNewRole(viewingAdmin.role);
                          setViewingAdmin(null);
                        }}
                      >
                        Edit Role
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                      <div>
                        <p className="font-medium text-red-900">Delete Admin</p>
                        <p className="text-sm text-red-600">Permanently remove this administrator</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setViewingAdmin(null);
                          initiateDelete(viewingAdmin.id, viewingAdmin.email);
                        }}
                        className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </div>
                )}

                {viewingAdmin.id === currentAdmin?.id && (
                  <Alert>
                    <AlertDescription>
                      This is your own admin account. You cannot modify your own role or delete your account.
                    </AlertDescription>
                  </Alert>
                )}
              </div>

              <div className="flex justify-end pt-4 border-t">
                <Button onClick={() => setViewingAdmin(null)}>
                  Close
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteConfirmation.isOpen}
        onClose={() => setDeleteConfirmation({ isOpen: false, adminId: null, adminEmail: null })}
        onConfirm={performDelete}
        title="Delete Administrator"
        message={`Are you sure you want to delete admin: ${deleteConfirmation.adminEmail}?`}
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isDeleting}
        processingText="Deleting..."
      />
    </div>
  );
}
