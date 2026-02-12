import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { 
  ArrowLeft, 
  Eye, 
  User, 
  Calendar, 
  Tag, 
  FileText,
  Youtube,
  ExternalLink,
  Download,
  Image as ImageIcon
} from 'lucide-react';
import { ImageWithFallback } from './shared/ImageWithFallback';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { toast } from 'sonner@2.0.3';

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

interface BlogDetailProps {
  blogId: string;
  onBack: () => void;
}

export function BlogDetail({ blogId, onBack }: BlogDetailProps) {
  const [blog, setBlog] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    fetchBlog();
    incrementView();
  }, [blogId]);

  const fetchBlog = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/blog/${blogId}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setBlog(data);
      } else {
        toast.error('Blog post not found');
        onBack();
      }
    } catch (error) {
      console.error('Error fetching blog:', error);
      toast.error('Failed to load blog post');
      onBack();
    } finally {
      setLoading(false);
    }
  };

  const incrementView = async () => {
    try {
      await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/blog/${blogId}/view`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );
    } catch (error) {
      console.error('Error incrementing view:', error);
    }
  };

  const handleDownload = async (attachment: BlogPost['attachments'][0]) => {
    setDownloading(attachment.name);
    try {
      // Track download
      await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/blog/${blogId}/download`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ attachmentName: attachment.name })
        }
      );

      // Open download
      window.open(attachment.url, '_blank');
      
      toast.success(`${attachment.name} download started`);
    } catch (error) {
      console.error('Error downloading file:', error);
      toast.error('Download failed');
    } finally {
      setDownloading(null);
    }
  };

  const extractVideoId = (url: string): string | null => {
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const renderContent = (content: string) => {
    // Simple markdown-like rendering
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline">$1</a>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/^> (.+)$/gm, '<blockquote class="border-l-4 border-gray-300 pl-4 italic text-gray-600">$1</blockquote>')
      .split('\n')
      .map(line => {
        if (line.includes('<li>')) {
          return line;
        }
        return line ? `<p class="mb-4">${line}</p>` : '<br>';
      })
      .join('')
      .replace(/(<li>.*<\/li>)/gs, '<ul class="list-disc list-inside mb-4">$1</ul>');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-300 rounded w-1/4"></div>
            <div className="h-64 bg-gray-300 rounded-lg"></div>
            <div className="h-4 bg-gray-300 rounded w-3/4"></div>
            <div className="h-4 bg-gray-300 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Blog Post Not Found</h2>
          <Button onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <Button 
            variant="outline" 
            onClick={onBack}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Blog
          </Button>
          
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline">{blog.category}</Badge>
            <Badge className={blog.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
              {blog.status}
            </Badge>
            {blog.formats.hasVideo && (
              <Badge className="bg-red-100 text-red-800">
                <Youtube className="w-3 h-3 mr-1" />
                Video
              </Badge>
            )}
            {blog.formats.hasDocument && (
              <Badge className="bg-blue-100 text-blue-800">
                <FileText className="w-3 h-3 mr-1" />
                Document
              </Badge>
            )}
          </div>
          
          <h1 className="text-4xl font-bold text-gray-900 mb-4">{blog.title}</h1>
          
          <div className="flex flex-wrap items-center gap-6 text-gray-600 mb-6">
            <div className="flex items-center gap-2">
              <User className="w-5 h-5" />
              <span>{blog.author}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              <span>{formatDate(blog.date)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Eye className="w-5 h-5" />
              <span>{blog.views} views</span>
            </div>
          </div>

          {/* Excerpt */}
          {blog.excerpt && (
            <p className="text-xl text-gray-600 leading-relaxed mb-6 italic">
              {blog.excerpt}
            </p>
          )}
        </div>

        {/* Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Featured Image */}
            {blog.image && (
              <Card>
                <CardContent className="p-0">
                  <ImageWithFallback
                    src={blog.image}
                    alt={blog.title}
                    className="w-full h-64 object-cover rounded-lg"
                  />
                </CardContent>
              </Card>
            )}

            {/* Video Player */}
            {blog.youtubeUrl && extractVideoId(blog.youtubeUrl) && (
              <Card>
                <CardContent className="p-0">
                  <div className="aspect-video">
                    <iframe
                      width="100%"
                      height="100%"
                      src={`https://www.youtube.com/embed/${extractVideoId(blog.youtubeUrl)}`}
                      title={blog.title}
                      className="rounded-lg"
                      allowFullScreen
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Content */}
            <Card>
              <CardContent className="p-6">
                <div 
                  className="prose max-w-none text-gray-700 leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: renderContent(blog.content) }}
                />
              </CardContent>
            </Card>

            {/* Tags */}
            {blog.tags && blog.tags.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Tag className="w-5 h-5" />
                    Tags
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {blog.tags.map(tag => (
                      <Badge key={tag} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Download Options */}
            {((blog.attachments && blog.attachments.length > 0) || blog.youtubeUrl || blog.image) && (
              <Card>
                <CardHeader>
                  <CardTitle>Resources</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {blog.youtubeUrl && (
                    <Button
                      variant="outline"
                      className="w-full justify-between text-red-600 border-red-200 hover:bg-red-50"
                      onClick={() => window.open(blog.youtubeUrl, '_blank')}
                    >
                      <div className="flex items-center gap-2">
                        <Youtube className="w-4 h-4" />
                        Watch on YouTube
                      </div>
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  )}

                  {blog.image && (
                    <Button
                      variant="outline"
                      className="w-full justify-between text-purple-600 border-purple-200 hover:bg-purple-50"
                      onClick={() => window.open(blog.image, '_blank')}
                    >
                      <div className="flex items-center gap-2">
                        <ImageIcon className="w-4 h-4" />
                        View Image
                      </div>
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  )}

                  {blog.attachments?.map((attachment, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      className="w-full justify-between text-blue-600 border-blue-200 hover:bg-blue-50"
                      onClick={() => handleDownload(attachment)}
                      disabled={downloading === attachment.name}
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        <div className="text-left">
                          <div className="text-sm font-medium">
                            {attachment.name.length > 20 
                              ? attachment.name.substring(0, 20) + '...' 
                              : attachment.name}
                          </div>
                          <div className="text-xs text-gray-500">
                            {(attachment.size / 1024 / 1024).toFixed(2)} MB
                          </div>
                        </div>
                      </div>
                      <Download className="w-4 h-4" />
                    </Button>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Blog Info */}
            <Card>
              <CardHeader>
                <CardTitle>Post Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Author</dt>
                  <dd className="text-sm text-gray-900">{blog.author}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Published</dt>
                  <dd className="text-sm text-gray-900">{formatDate(blog.date)}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Category</dt>
                  <dd className="text-sm text-gray-900">{blog.category}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Views</dt>
                  <dd className="text-sm text-gray-900">{blog.views.toLocaleString()}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Status</dt>
                  <dd className="text-sm text-gray-900 capitalize">{blog.status}</dd>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}