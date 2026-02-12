import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { 
  Search, 
  Edit, 
  Trash2,
  Eye,
  Video,
  FileText,
  Calendar,
  User,
  ExternalLink,
  Youtube,
  Image as ImageIcon
} from 'lucide-react';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { useAdminAuth } from '../../utils/adminAuth';
import { toast } from 'sonner@2.0.3';
import { ConfirmationModal } from '../ui/confirmation-modal';
import { CustomPagination } from '../ui/custom-pagination';

interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  date: string;
  category: string;
  image?: string;
  youtubeUrl?: string;
  formats: {
    hasVideo: boolean;
    hasDocument: boolean;
  };
  views: number;
  status: 'draft' | 'published';
  tags: string[];
  attachments: Array<{
    name: string;
    url: string;
    type: string;
    size: number;
    formatType: string;
  }>;
  createdAt: string;
}

interface BlogsListProps {
  onClose: () => void;
  onEdit?: (blog: BlogPost) => void;
}

export function BlogsList({ onClose, onEdit }: BlogsListProps) {
  const { getAccessToken, admin } = useAdminAuth();
  
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Confirmation Modal State
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    blog: BlogPost | null;
  }>({
    isOpen: false,
    blog: null
  });

  // Check if user is moderator (view-only)
  const isModerator = admin?.role === 'moderator';

  useEffect(() => {
    fetchBlogs();
  }, []);

  const fetchBlogs = async () => {
    try {
      setLoading(true);
      const accessToken = await getAccessToken();
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/blog`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken || publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setBlogs(data);
      } else {
        toast.error('Failed to fetch blog posts');
      }
    } catch (error) {
      console.error('Error fetching blogs:', error);
      toast.error('Failed to fetch blog posts');
    } finally {
      setLoading(false);
    }
  };

  const initiateDelete = (blog: BlogPost) => {
    setDeleteConfirmation({
      isOpen: true,
      blog
    });
  };

  const performDelete = async () => {
    const blog = deleteConfirmation.blog;
    if (!blog) return;

    setDeleting(blog.id);
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        toast.error('Authentication required');
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/blog/${blog.id}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        setBlogs(prev => prev.filter(b => b.id !== blog.id));
        toast.success('Blog post deleted successfully');
      } else {
        toast.error('Failed to delete blog post');
      }
    } catch (error) {
      console.error('Error deleting blog:', error);
      toast.error('Failed to delete blog post');
    } finally {
      setDeleting(null);
      setDeleteConfirmation({ isOpen: false, blog: null });
    }
  };

  const getFormatIcons = (formats: BlogPost['formats'], blog: BlogPost) => {
    const icons = [];
    
    // Safety check for formats
    const safeFormats = formats || { hasVideo: false, hasDocument: false };
    
    if (safeFormats.hasVideo && blog.youtubeUrl) {
      icons.push(
        <div key="video" className="flex items-center gap-1 text-red-600">
          <Youtube className="w-4 h-4" />
          <span className="text-xs">Video</span>
        </div>
      );
    }
    
    if (safeFormats.hasDocument && blog.attachments?.some(a => a.formatType === 'document')) {
      icons.push(
        <div key="document" className="flex items-center gap-1 text-blue-600">
          <FileText className="w-4 h-4" />
          <span className="text-xs">Document</span>
        </div>
      );
    }
    
    if (blog.image) {
      icons.push(
        <div key="image" className="flex items-center gap-1 text-purple-600">
          <ImageIcon className="w-4 h-4" />
          <span className="text-xs">Image</span>
        </div>
      );
    }
    
    return icons;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'published':
        return 'bg-green-100 text-green-800';
      case 'draft':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredBlogs = blogs.filter(blog =>
    blog.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    blog.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
    blog.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    blog.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
    blog.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination calculations
  const totalPages = Math.ceil(filteredBlogs.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedBlogs = filteredBlogs.slice(startIndex, endIndex);

  // Reset to page 1 on search
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Loading Blog Posts...</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="animate-pulse">
                  <div className="h-20 bg-gray-200 rounded-lg"></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>All Blog Posts ({filteredBlogs.length})</span>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search blog posts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Blog Posts List */}
          {filteredBlogs.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {searchQuery ? 'No blog posts found' : 'No blog posts yet'}
              </h3>
              <p className="text-gray-600">
                {searchQuery ? 'Try adjusting your search query' : 'Start by creating your first blog post'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {paginatedBlogs.map(blog => (
                <Card key={blog.id} className="border hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        {/* Title and Excerpt */}
                        <div className="mb-3">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-lg font-semibold text-gray-900">
                              {blog.title}
                            </h3>
                            <Badge className={getStatusColor(blog.status)}>
                              {blog.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600 line-clamp-2">
                            {blog.excerpt}
                          </p>
                        </div>

                        {/* Metadata */}
                        <div className="flex flex-wrap items-center gap-4 mb-3 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <User className="w-4 h-4" />
                            {blog.author}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {formatDate(blog.date)}
                          </span>
                          <Badge variant="outline" className="text-xs">
                            {blog.category}
                          </Badge>
                        </div>

                        {/* Format Icons */}
                        <div className="flex flex-wrap items-center gap-3 mb-3">
                          {getFormatIcons(blog.formats, blog)}
                        </div>

                        {/* Attachments */}
                        {blog.attachments && blog.attachments.length > 0 && (
                          <div className="mb-3">
                            <p className="text-xs text-gray-500 mb-2">Attachments:</p>
                            <div className="flex flex-wrap gap-2">
                              {blog.attachments.map((attachment, index) => (
                                <Badge key={`${blog.id}-attachment-${index}-${attachment.name}`} variant="secondary" className="text-xs">
                                  {attachment.name} ({(attachment.size / 1024 / 1024).toFixed(2)} MB)
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Stats */}
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Eye className="w-3 h-3" />
                            {blog.views} views
                          </span>
                          <span>Created {formatDate(blog.createdAt || blog.date)}</span>
                        </div>

                        {/* Tags */}
                        {blog.tags && blog.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {blog.tags.map((tag, index) => (
                              <Badge key={`${blog.id}-tag-${index}-${tag}`} variant="secondary" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-2 ml-4">
                        {/* View Links */}
                        <div className="flex flex-col gap-1">
                          {blog.youtubeUrl && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => window.open(blog.youtubeUrl, '_blank')}
                              className="justify-start p-1 h-auto text-red-600"
                            >
                              <Youtube className="w-4 h-4 mr-1" />
                              Video
                            </Button>
                          )}
                          {blog.image && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => window.open(blog.image, '_blank')}
                              className="justify-start p-1 h-auto text-purple-600"
                            >
                              <ImageIcon className="w-4 h-4 mr-1" />
                              Image
                            </Button>
                          )}
                          {blog.attachments?.map((attachment, index) => (
                            <Button
                              key={`${blog.id}-attachment-btn-${index}-${attachment.url}`}
                              variant="ghost"
                              size="sm"
                              onClick={() => window.open(attachment.url, '_blank')}
                              className="justify-start p-1 h-auto text-blue-600"
                            >
                              <FileText className="w-4 h-4 mr-1" />
                              {attachment.name.length > 15 
                                ? attachment.name.substring(0, 15) + '...' 
                                : attachment.name}
                            </Button>
                          ))}
                        </div>

                        {/* Edit/Delete Actions */}
                        <div className="flex gap-2 mt-2">
                          {onEdit && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onEdit(blog)}
                            >
                              {isModerator ? (
                                <>
                                  <Eye className="w-4 h-4 mr-1" />
                                  Preview
                                </>
                              ) : (
                                <>
                                  <Edit className="w-4 h-4 mr-1" />
                                  Edit
                                </>
                              )}
                            </Button>
                          )}
                          
                          {!isModerator && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => initiateDelete(blog)}
                              disabled={deleting === blog.id}
                              className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              {deleting === blog.id ? 'Deleting...' : 'Delete'}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              <CustomPagination
                currentPage={currentPage}
                totalItems={filteredBlogs.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={setItemsPerPage}
                pageSizeOptions={[10, 20, 50, 100]}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteConfirmation.isOpen}
        onClose={() => setDeleteConfirmation({ isOpen: false, blog: null })}
        onConfirm={performDelete}
        title="Delete Blog Post"
        message={`Are you sure you want to delete "${deleteConfirmation.blog?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        isLoading={!!deleting}
        processingText="Deleting..."
      />
    </div>
  );
}
