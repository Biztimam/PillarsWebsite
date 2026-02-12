import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { 
  X, 
  BarChart3, 
  FileText, 
  MessageSquare, 
  Users, 
  Download, 
  Eye,
  Calendar,
  Mail,
  Plus,
  Upload,
  TrendingUp,
  Activity,
  Shield,
  Settings
} from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { useAdminAuth } from '../utils/adminAuth';
import { AddTeaching } from './admin/AddTeaching';
import { AddBlogPost } from './admin/AddBlogPost';
import { ContentLibrary } from './admin/ContentLibrary';
import { RealTimeAnalytics } from './admin/RealTimeAnalytics';
import { DownloadTracker } from './admin/DownloadTracker';
import { TeachingsList } from './admin/TeachingsList';
import { BlogsList } from './admin/BlogsList';
import { AdminManagement } from './admin/AdminManagement';
import { AuditLogs } from './admin/AuditLogs';
import { SubscriberManagement } from './admin/SubscriberManagement';
import { ContactManagement } from './admin/ContactManagement';
import { ContactManagementPage } from './admin/ContactManagementPage';
import { LiveStatisticsCard } from './admin/LiveStatisticsCard';
import { CheckCircle } from 'lucide-react';

interface AdminPanelProps {
  onClose: () => void;
}

type AdminView = 'dashboard' | 'add-teaching' | 'add-blog' | 'content-library' | 'analytics' | 'teachings-list' | 'blog-list' | 'subscribers-list' | 'downloads-tracker' | 'edit-teaching' | 'edit-blog' | 'admin-management' | 'audit-logs' | 'contact-management-page';

interface AdminStats {
  teachings: number;
  blogPosts: number;
  contacts: number;
  subscriptions: number;
  totalDownloads: number;
  totalViews: number;
  recentContacts: Array<{
    id: string;
    name: string;
    email: string;
    type: string;
    subject: string;
    timestamp: string;
    status: string;
  }>;
  mostDownloadedTitle: string;
  mostDownloadedCount: number;
  downloadsToday: number;
}

export function AdminPanel({ onClose }: AdminPanelProps) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<AdminView>('dashboard');
  const [editingTeaching, setEditingTeaching] = useState<any>(null);
  const [editingBlog, setEditingBlog] = useState<any>(null);

  const { isAuthenticated, admin, hasRole, getAccessToken } = useAdminAuth();

  useEffect(() => {
    fetchAdminStats();
    // Set up real-time updates every 30 seconds
    const interval = setInterval(fetchAdminStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchAdminStats = async () => {
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        console.error('No access token available');
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/stats?realtime=true`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setStats(data);
      } else {
        // Fallback stats for demo
        setStats({
          teachings: 15,
          blogPosts: 8,
          contacts: 23,
          subscriptions: 156,
          totalDownloads: 2847,
          totalViews: 8932,
          recentContacts: [
            {
              id: '1',
              name: 'John Doe',
              email: 'john@example.com',
              type: 'general',
              subject: 'General Enquiry',
              timestamp: new Date().toISOString(),
              status: 'new'
            },
            {
              id: '2',
              name: 'Mary Smith',
              email: 'mary@example.com',
              type: 'prayer',
              subject: 'Prayer Request',
              timestamp: new Date(Date.now() - 3600000).toISOString(),
              status: 'new'
            }
          ],
          mostDownloadedTitle: 'Walking in Faith Series',
          mostDownloadedCount: 150,
          downloadsToday: 20
        });
      }
    } catch (error) {
      console.error('Error fetching admin stats:', error);
      setStats({
        teachings: 15,
        blogPosts: 8,
        contacts: 23,
        subscriptions: 156,
        totalDownloads: 2847,
        totalViews: 8932,
        recentContacts: []
      });
    } finally {
      setLoading(false);
    }
  };

  const getContactSubjectColor = (subject: string) => {
    const subjectLower = subject?.toLowerCase() || '';
    switch (subjectLower) {
      case 'prayer request':
        return 'bg-purple-100 text-purple-800';
      case 'counseling':
        return 'bg-blue-100 text-blue-800';
      case 'general enquiry':
        return 'bg-gray-100 text-gray-800';
      case 'other':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Date not available';
    const date = new Date(dateString);
    // Check if date is valid
    if (isNaN(date.getTime())) {
      return 'Date not available';
    }
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const handleAddSuccess = () => {
    setCurrentView('dashboard');
    setEditingTeaching(null);
    setEditingBlog(null);
    fetchAdminStats(); // Refresh stats
  };

  const handleEditTeaching = (teaching: any) => {
    setEditingTeaching(teaching);
    setCurrentView('edit-teaching');
  };

  const handleEditBlog = (blog: any) => {
    setEditingBlog(blog);
    setCurrentView('edit-blog');
  };

  const renderCurrentView = () => {
    switch (currentView) {
      case 'add-teaching':
        return (
          <AddTeaching
            onSuccess={handleAddSuccess}
            onCancel={() => setCurrentView('dashboard')}
          />
        );
      case 'edit-teaching':
        return (
          <AddTeaching
            onSuccess={handleAddSuccess}
            onCancel={() => setCurrentView('teachings-list')}
            editingTeaching={editingTeaching}
          />
        );
      case 'add-blog':
        return (
          <AddBlogPost
            onSuccess={handleAddSuccess}
            onCancel={() => setCurrentView('dashboard')}
          />
        );
      case 'edit-blog':
        return (
          <AddBlogPost
            onSuccess={handleAddSuccess}
            onCancel={() => setCurrentView('blog-list')}
            editingBlog={editingBlog}
          />
        );
      case 'content-library':
        return (
          <ContentLibrary
            onClose={() => setCurrentView('dashboard')}
          />
        );
      case 'analytics':
        return (
          <RealTimeAnalytics
            onClose={() => setCurrentView('dashboard')}
          />
        );
      case 'downloads-tracker':
        return (
          <DownloadTracker
            onClose={() => setCurrentView('dashboard')}
          />
        );
      case 'teachings-list':
        return (
          <TeachingsList
            onClose={() => setCurrentView('dashboard')}
            onEdit={handleEditTeaching}
          />
        );
      case 'blog-list':
        return (
          <BlogsList
            onClose={() => setCurrentView('dashboard')}
            onEdit={handleEditBlog}
          />
        );
      case 'subscribers-list':
        return (
          <SubscriberManagement
            onBack={() => setCurrentView('dashboard')}
          />
        );
      case 'admin-management':
        return (
          <AdminManagement
            onBack={() => setCurrentView('dashboard')}
          />
        );
      case 'audit-logs':
        return (
          <AuditLogs
            onBack={() => setCurrentView('dashboard')}
          />
        );
      case 'contact-management-page':
        return (
          <ContactManagementPage
            onBack={() => setCurrentView('dashboard')}
          />
        );
      default:
        return renderDashboard();
    }
  };

  const renderDashboard = () => {
    return (
      <>
        {/* Stats Overview - Now Clickable */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <Card 
            className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer group"
            onClick={() => setCurrentView('teachings-list')}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium group-hover:text-blue-600 transition-colors">Total Teachings</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground group-hover:text-blue-600 transition-colors" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.teachings}</div>
              <p className="text-xs text-muted-foreground">Click to view all</p>
            </CardContent>
          </Card>

          <Card 
            className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer group"
            onClick={() => setCurrentView('blog-list')}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium group-hover:text-green-600 transition-colors">Blog Posts</CardTitle>
              <MessageSquare className="h-4 w-4 text-muted-foreground group-hover:text-green-600 transition-colors" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.blogPosts}</div>
              <p className="text-xs text-muted-foreground">Click to manage</p>
            </CardContent>
          </Card>

          <Card 
            className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer group"
            onClick={() => setCurrentView('subscribers-list')}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium group-hover:text-purple-600 transition-colors">Subscribers</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground group-hover:text-purple-600 transition-colors" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.subscriptions}</div>
              <p className="text-xs text-muted-foreground">Click to view list</p>
            </CardContent>
          </Card>

          <Card 
            className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer group"
            onClick={() => setCurrentView('downloads-tracker')}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium group-hover:text-orange-600 transition-colors">Total Downloads</CardTitle>
              <Download className="h-4 w-4 text-muted-foreground group-hover:text-orange-600 transition-colors" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalDownloads?.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Click for details</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className={`grid gap-6 mb-8 ${hasRole('super_admin') ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'}`}>
          {/* Add Teaching - Editor and Super Admin Only */}
          {hasRole('editor') && (
            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow cursor-pointer" 
                  onClick={() => setCurrentView('add-teaching')}>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Plus className="w-5 h-5 mr-2 text-blue-600" />
                  Add Teaching
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-4">
                  Upload new video, audio, or document teachings with file tracking and download capabilities.
                </p>
                <Button className="w-full">
                  <Upload className="w-4 h-4 mr-2" />
                  Add New Teaching
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Add Blog Post - Editor and Super Admin Only */}
          {hasRole('editor') && (
            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow cursor-pointer"
                  onClick={() => setCurrentView('add-blog')}>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Plus className="w-5 h-5 mr-2 text-green-600" />
                  Add Blog Post
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-4">
                  Create and publish new blog posts with rich content and multimedia support.
                </p>
                <Button className="w-full" variant="outline">
                  <FileText className="w-4 h-4 mr-2" />
                  Create Blog Post
                </Button>
              </CardContent>
            </Card>
          )}

          <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow cursor-pointer"
                onClick={() => setCurrentView('content-library')}>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Eye className="w-5 h-5 mr-2 text-purple-600" />
                Content Library
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 mb-4">
                Manage existing content, view download statistics, and organize your library.
              </p>
              <Button className="w-full" variant="outline">
                <FileText className="w-4 h-4 mr-2" />
                Manage Content
              </Button>
            </CardContent>
          </Card>

          {/* Admin Management - Super Admin Only */}
          {hasRole('super_admin') && (
            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow cursor-pointer"
                  onClick={() => setCurrentView('admin-management')}>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Shield className="w-5 h-5 mr-2 text-red-600" />
                  Admin Management
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-4">
                  Manage administrator accounts, roles, and permissions. View audit logs.
                </p>
                <Button className="w-full" variant="outline">
                  <Settings className="w-4 h-4 mr-2" />
                  Manage Admins
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Admin Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className={`grid w-full gap-1 ${hasRole('editor') ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'}`}>
            <TabsTrigger value="overview" className="text-xs sm:text-sm">Real-Time</TabsTrigger>
            <TabsTrigger value="contacts" className="text-xs sm:text-sm">Contacts</TabsTrigger>
            <TabsTrigger value="content" className="text-xs sm:text-sm">Content</TabsTrigger>
            <TabsTrigger value="analytics" className="text-xs sm:text-sm">Analytics</TabsTrigger>
            {hasRole('editor') && (
              <TabsTrigger value="audit" className="text-xs sm:text-sm col-span-2 sm:col-span-1">Audit Logs</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Real-Time Stats - Using New Component */}
              <LiveStatisticsCard className="" refreshInterval={30000} />

              {/* Recent Contacts */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Mail className="w-5 h-5 mr-2" />
                    Recent Contacts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {stats?.recentContacts?.slice(0, 3).map((contact) => (
                      <div key={contact.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <div className="font-medium">{contact.name}</div>
                          <div className="text-sm text-gray-600">{contact.email}</div>
                        </div>
                        <div className="text-right">
                          <Badge className={getContactSubjectColor(contact.subject)}>
                            {contact.subject}
                          </Badge>
                          <div className="text-xs text-gray-500 mt-1">
                            {formatDate(contact.timestamp)}
                          </div>
                        </div>
                      </div>
                    ))}
                    {(!stats?.recentContacts || stats.recentContacts.length === 0) && (
                      <div className="text-center py-4 text-gray-500">
                        No recent contacts
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="contacts" className="space-y-6">
            <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-indigo-50">
              <CardHeader>
                <CardTitle className="flex items-center text-2xl">
                  <MessageSquare className="w-6 h-6 mr-3 text-blue-600" />
                  Contact Management System
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="bg-white p-6 rounded-lg border-2 border-blue-200">
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <Mail className="w-6 h-6 text-blue-600" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        Full Contact Management with Pagination
                      </h3>
                      <p className="text-gray-600 mb-4">
                        As your ministry grows, you'll receive many contact messages. We've created a dedicated 
                        contact management page with professional pagination features to help you efficiently 
                        manage all your contacts.
                      </p>
                      <div className="grid md:grid-cols-3 gap-4 mb-4">
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          Full pagination support
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          Advanced filtering options
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          Subject-based categorization
                        </div>
                      </div>
                      <Button 
                        onClick={() => setCurrentView('contact-management-page')}
                        size="lg"
                        className="w-full md:w-auto"
                      >
                        <MessageSquare className="w-4 h-4 mr-2" />
                        Open Contact Management Page
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Quick Stats Preview */}
                <div className="grid md:grid-cols-3 gap-4">
                  <Card className="border-0 shadow-md">
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600">Total Contacts</p>
                          <p className="text-2xl font-bold text-gray-900">{stats?.contacts || 0}</p>
                        </div>
                        <MessageSquare className="w-8 h-8 text-blue-500" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border-0 shadow-md">
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600">Recent Contacts</p>
                          <p className="text-2xl font-bold text-blue-600">
                            {stats?.recentContacts?.length || 0}
                          </p>
                        </div>
                        <Mail className="w-8 h-8 text-blue-500" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border-0 shadow-md bg-gradient-to-br from-orange-50 to-orange-100">
                    <CardContent className="pt-6">
                      <div>
                        <p className="text-sm text-orange-700 font-medium mb-2">Action Required</p>
                        <Button 
                          onClick={() => setCurrentView('contact-management-page')}
                          variant="outline"
                          className="w-full border-orange-300 hover:bg-orange-200"
                        >
                          Manage All Contacts
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Recent Contacts Preview */}
                <Card className="border-0 shadow-md">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center">
                        <Mail className="w-5 h-5 mr-2" />
                        Recent Contacts Preview
                      </span>
                      <Badge variant="secondary">Last 3</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {stats?.recentContacts?.slice(0, 3).map((contact) => (
                        <div key={contact.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                          <div>
                            <div className="font-medium">{contact.name}</div>
                            <div className="text-sm text-gray-600">{contact.email}</div>
                          </div>
                          <div className="text-right">
                            <Badge className={getContactSubjectColor(contact.subject)}>
                              {contact.subject}
                            </Badge>
                            <div className="text-xs text-gray-500 mt-1">
                              {formatDate(contact.timestamp)}
                            </div>
                          </div>
                        </div>
                      ))}
                      {(!stats?.recentContacts || stats.recentContacts.length === 0) && (
                        <div className="text-center py-8 text-gray-500">
                          <MessageSquare className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                          <p>No recent contacts</p>
                        </div>
                      )}
                    </div>
                    {stats?.recentContacts && stats.recentContacts.length > 0 && (
                      <Button 
                        onClick={() => setCurrentView('contact-management-page')}
                        variant="outline"
                        className="w-full mt-4"
                      >
                        View All Contacts
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="content" className="space-y-6">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle>Content Management</CardTitle>
                <p className="text-gray-600">Manage teachings, blog posts, and media files</p>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="text-center py-6">
                    <FileText className="w-12 h-12 text-blue-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Teaching Content</h3>
                    <p className="text-gray-600 mb-4">
                      Upload Word, PDF, video and audio files with tracking.
                    </p>
                    <Button onClick={() => setCurrentView('add-teaching')}>
                      <Plus className="w-4 h-4 mr-2" />
                      Add Teaching
                    </Button>
                  </div>
                  <div className="text-center py-6">
                    <MessageSquare className="w-12 h-12 text-green-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Blog Posts</h3>
                    <p className="text-gray-600 mb-4">
                      Create engaging blog posts with multimedia content.
                    </p>
                    <Button variant="outline" onClick={() => setCurrentView('add-blog')}>
                      <Plus className="w-4 h-4 mr-2" />
                      Add Blog Post
                    </Button>
                  </div>
                  <div className="text-center py-6">
                    <FileText className="w-12 h-12 text-purple-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Content Library</h3>
                    <p className="text-gray-600 mb-4">
                      View and manage all uploaded files with download tracking.
                    </p>
                    <Button variant="outline" onClick={() => setCurrentView('content-library')}>
                      <Eye className="w-4 h-4 mr-2" />
                      View Library
                    </Button>
                  </div>
                  <div className="text-center py-6">
                    <BarChart3 className="w-12 h-12 text-orange-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Analytics</h3>
                    <p className="text-gray-600 mb-4">
                      Track file downloads, views, and engagement metrics.
                    </p>
                    <Button variant="outline" onClick={() => setCurrentView('analytics')}>
                      <BarChart3 className="w-4 h-4 mr-2" />
                      View Analytics
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <TrendingUp className="w-5 h-5 mr-2 text-blue-500" />
                    Real-Time Analytics
                  </CardTitle>
                  <p className="text-gray-600">Live engagement tracking</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium text-blue-800">Content Engagement</span>
                        <Badge className="bg-blue-200 text-blue-800">Live</Badge>
                      </div>
                      <div className="text-2xl font-bold text-blue-900">
                        {stats?.totalViews ? (stats.totalViews / stats.teachings * 1.2).toFixed(1) : '0'}%
                      </div>
                      <div className="text-sm text-blue-700">Average engagement rate</div>
                    </div>
                    
                    <div className="p-4 bg-gradient-to-r from-green-50 to-green-100 rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium text-green-800">Download Rate</span>
                        <Badge className="bg-green-200 text-green-800">Trending</Badge>
                      </div>
                      <div className="text-2xl font-bold text-green-900">
                        {stats?.totalDownloads ? (stats.totalDownloads / stats.totalViews * 100).toFixed(1) : '0'}%
                      </div>
                      <div className="text-sm text-green-700">Views to downloads</div>
                    </div>
                  </div>
                  
                  <Button 
                    className="w-full mt-6" 
                    onClick={() => setCurrentView('analytics')}
                  >
                    <BarChart3 className="w-4 h-4 mr-2" />
                    View Full Analytics
                  </Button>
                </CardContent>
              </Card>
              
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Download className="w-5 h-5 mr-2 text-orange-500" />
                    Download Tracking
                  </CardTitle>
                  <p className="text-gray-600">Monitor file downloads</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-4 bg-gradient-to-r from-orange-50 to-orange-100 rounded-lg">
                      <div className="text-sm font-medium text-orange-800 mb-2">Most Downloaded</div>
                      <div className="text-lg font-bold text-orange-900">
                        {stats?.mostDownloadedTitle || 'No teachings yet'}
                      </div>
                      <div className="text-sm text-orange-700">
                        {stats?.mostDownloadedCount || 0} downloads
                      </div>
                    </div>
                    
                    <div className="p-4 bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg">
                      <div className="text-sm font-medium text-purple-800 mb-2">Recent Activity</div>
                      <div className="text-lg font-bold text-purple-900">
                        {stats?.downloadsToday || 0}
                      </div>
                      <div className="text-sm text-purple-700">Downloads today</div>
                    </div>
                  </div>
                  
                  <Button 
                    variant="outline" 
                    className="w-full mt-6"
                    onClick={() => setCurrentView('downloads-tracker')}
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Track Downloads
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Audit Logs Tab */}
          {hasRole('editor') && (
            <TabsContent value="audit" className="space-y-6">
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Activity className="w-5 h-5 mr-2 text-blue-500" />
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <p className="text-gray-600 mb-4">
                      View detailed audit logs and system activity.
                    </p>
                    <Button 
                      className="w-full"
                      onClick={() => setCurrentView('audit-logs')}
                    >
                      <Activity className="w-4 h-4 mr-2" />
                      View Full Audit Logs
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </>
    );
  };

  if (loading) {
    return (
      <section className="py-16 bg-gray-50 min-h-screen">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-4xl font-bold text-gray-900">Admin Dashboard</h1>
            <Button variant="outline" onClick={onClose}>
              <X className="w-4 h-4 mr-2" />
              Close
            </Button>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader className="pb-2">
                  <div className="h-4 bg-gray-300 rounded w-1/2"></div>
                </CardHeader>
                <CardContent>
                  <div className="h-8 bg-gray-300 rounded w-3/4"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-6 sm:py-8 md:py-12 lg:py-16 bg-gray-50 min-h-screen">
      <div className="container mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        {/* Header - Improved mobile spacing and layout */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6 md:mb-8">
          <div className="w-full sm:w-auto">
            <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 mb-1 sm:mb-2">
              {currentView === 'dashboard' && 'Admin Dashboard'}
              {currentView === 'add-teaching' && 'Add New Teaching'}
              {currentView === 'edit-teaching' && 'Edit Teaching'}
              {currentView === 'add-blog' && 'Add New Blog Post'}
              {currentView === 'edit-blog' && 'Edit Blog Post'}
              {currentView === 'content-library' && 'Content Library'}
              {currentView === 'analytics' && 'Real-Time Analytics'}
              {currentView === 'downloads-tracker' && 'Download Tracking'}
              {currentView === 'teachings-list' && 'Teachings Management'}
              {currentView === 'blog-list' && 'Blog Posts Management'}
              {currentView === 'subscribers-list' && 'Subscribers Management'}
              {currentView === 'contact-management-page' && 'Contact Management'}
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              {currentView === 'dashboard' && 'Manage your ministry content and monitor real-time engagement'}
              {currentView === 'add-teaching' && 'Upload and manage teaching content'}
              {currentView === 'edit-teaching' && 'Update teaching content and settings'}
              {currentView === 'add-blog' && 'Create and publish blog posts'}
              {currentView === 'edit-blog' && 'Update blog post content and settings'}
              {currentView === 'content-library' && 'View and manage all uploaded files with download tracking'}
              {currentView === 'analytics' && 'Monitor live analytics and engagement metrics'}
              {currentView === 'downloads-tracker' && 'Track individual download statistics'}
              {currentView === 'teachings-list' && 'View and manage all teaching content'}
              {currentView === 'blog-list' && 'Manage blog posts and view engagement'}
              {currentView === 'subscribers-list' && 'Manage newsletter subscribers'}
              {currentView === 'contact-management-page' && 'Manage contacts and responses'}
            </p>
          </div>
          <div className="flex flex-row sm:flex-row items-center gap-2 w-full sm:w-auto">
            {currentView !== 'dashboard' && (
              <Button 
                variant="outline" 
                onClick={() => setCurrentView('dashboard')} 
                className="touch-target flex-1 sm:flex-none min-h-[44px]"
              >
                <BarChart3 className="w-4 h-4 mr-2" />
                <span className="hidden sm:inline">Dashboard</span>
                <span className="sm:hidden">Back</span>
              </Button>
            )}
            <Button 
              variant="outline" 
              onClick={onClose} 
              className="touch-target flex-1 sm:flex-none min-h-[44px]"
            >
              <X className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Close Dashboard</span>
              <span className="sm:hidden">Close</span>
            </Button>
          </div>
        </div>

        {/* Render current view */}
        {renderCurrentView()}
      </div>
    </section>
  );
}