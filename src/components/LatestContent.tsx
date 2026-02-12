import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  Clock, 
  Download, 
  Eye, 
  Video, 
  Music, 
  FileText,
  ArrowRight,
  Calendar,
  User
} from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface LatestContentProps {
  onNavigateToTeachings: () => void;
  onNavigateToBlogs: () => void;
}

interface Teaching {
  id: string;
  title: string;
  description: string;
  speaker: string;
  date: string;
  category: string;
  thumbnail?: string;
  formats?: {
    hasVideo: boolean;
    hasAudio: boolean;
    hasPdf: boolean;
  };
  downloads: number;
  views: number;
  youtubeUrl?: string;
}

interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  author: string;
  date: string;
  category: string;
  image?: string;
  formats?: {
    hasVideo: boolean;
    hasDocument: boolean;
  };
  views: number;
  youtubeUrl?: string;
}

interface LatestContentData {
  latestTeaching: Teaching | null;
  latestBlog: BlogPost | null;
  recentTeachings: Teaching[];
  recentBlogs: BlogPost[];
}

export function LatestContent({ onNavigateToTeachings, onNavigateToBlogs }: LatestContentProps) {
  const [content, setContent] = useState<LatestContentData>({
    latestTeaching: null,
    latestBlog: null,
    recentTeachings: [],
    recentBlogs: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLatestContent();
  }, []);

  const fetchLatestContent = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/latest`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        
        // Helper function to validate teaching data
        const isValidTeaching = (teaching: any) => {
          return teaching && 
                 teaching.title && teaching.title.trim().length >= 3 &&
                 teaching.description && teaching.description.trim().length >= 10 &&
                 teaching.speaker && teaching.speaker.trim().length >= 1 &&
                 teaching.theme && teaching.theme.trim().length >= 1 &&
                 teaching.category && teaching.category.trim().length >= 1 &&
                 teaching.date && !isNaN(new Date(teaching.date).getTime());
        };
        
        // Helper function to validate blog data
        const isValidBlog = (blog: any) => {
          return blog && 
                 blog.title && blog.title.trim().length >= 3 &&
                 blog.content && blog.content.trim().length >= 10;
        };
        
        // Ensure data has proper format structure and filter out invalid entries
        const processedData = {
          ...data,
          latestTeaching: (data.latestTeaching && isValidTeaching(data.latestTeaching)) ? {
            ...data.latestTeaching,
            formats: data.latestTeaching.formats || {
              hasVideo: !!data.latestTeaching.youtubeUrl,
              hasAudio: !!data.latestTeaching.audioUrl,
              hasPdf: !!data.latestTeaching.documentUrl
            }
          } : null,
          latestBlog: (data.latestBlog && isValidBlog(data.latestBlog)) ? {
            ...data.latestBlog,
            formats: data.latestBlog.formats || {
              hasVideo: !!data.latestBlog.youtubeUrl,
              hasDocument: !!data.latestBlog.attachments?.length
            }
          } : null,
          recentTeachings: (data.recentTeachings || [])
            .filter(isValidTeaching)
            .map((teaching: any) => ({
              ...teaching,
              formats: teaching.formats || {
                hasVideo: !!teaching.youtubeUrl,
                hasAudio: !!teaching.audioUrl,
                hasPdf: !!teaching.documentUrl
              }
            })),
          recentBlogs: (data.recentBlogs || [])
            .filter(isValidBlog)
            .map((blog: any) => ({
              ...blog,
              formats: blog.formats || {
                hasVideo: !!blog.youtubeUrl,
              hasDocument: !!blog.attachments?.length
            }
          }))
        };
        setContent(processedData);
      } else {
        console.error('Failed to fetch latest content');
        // Set fallback content
        setContent(getFallbackContent());
      }
    } catch (error) {
      console.error('Error fetching latest content:', error);
      // Set fallback content
      setContent(getFallbackContent());
    } finally {
      setLoading(false);
    }
  };

  const getFallbackContent = (): LatestContentData => {
    // Return empty state - no hard-coded data
    return {
      latestTeaching: null,
      latestBlog: null,
      recentTeachings: [],
      recentBlogs: []
    };
  };

  const getFormatIcon = (formats: any) => {
    const icons = [];
    if (formats?.hasVideo) icons.push(<Video key="video" className="w-4 h-4 text-red-600" />);
    if (formats?.hasAudio) icons.push(<Music key="audio" className="w-4 h-4 text-green-600" />);
    if (formats?.hasPdf) icons.push(<FileText key="pdf" className="w-4 h-4 text-blue-600" />);
    if (formats?.hasDocument) icons.push(<FileText key="doc" className="w-4 h-4 text-purple-600" />);
    return icons;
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
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <section className="py-16 bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Latest Content</h2>
            <div className="animate-pulse">
              <div className="h-4 bg-gray-300 rounded w-1/3 mx-auto"></div>
            </div>
          </div>
          
          <div className="grid lg:grid-cols-2 gap-8 mb-12">
            {[1, 2].map(i => (
              <div key={i} className="animate-pulse">
                <div className="h-64 bg-gray-300 rounded-lg"></div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">Latest Content</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Stay up to date with our newest teachings and blog posts. Fresh content to strengthen your faith journey.
          </p>
        </div>

        {/* Latest Teaching and Blog Post */}
        <div className="grid lg:grid-cols-2 gap-8 mb-12">
          {/* Latest Teaching */}
          <Card className="border-0 shadow-2xl hover:shadow-3xl transition-all duration-300 group overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <Badge className="bg-white/20 text-white border-white/30">
                  Latest Teaching
                </Badge>
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-2xl font-bold mb-2">
                {content.latestTeaching?.title || 'No Recent Teachings'}
              </h3>
              {content.latestTeaching && (
                <div className="flex items-center gap-4 text-blue-100">
                  <span className="flex items-center gap-1">
                    <User className="w-4 h-4" />
                    {content.latestTeaching.speaker}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {formatDate(content.latestTeaching.date)}
                  </span>
                </div>
              )}
            </div>
            
            {content.latestTeaching && (
              <CardContent className="p-6">
                <p className="text-gray-600 mb-4 line-clamp-3">
                  {content.latestTeaching.description}
                </p>
                
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    {getFormatIcon(content.latestTeaching.formats)}
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {content.latestTeaching.category}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span className="flex items-center gap-1">
                      <Download className="w-4 h-4" />
                      {content.latestTeaching.downloads} downloads
                    </span>
                    <span className="flex items-center gap-1">
                      <Eye className="w-4 h-4" />
                      {content.latestTeaching.views} views
                    </span>
                  </div>
                </div>
                
                <Button 
                  onClick={onNavigateToTeachings}
                  className="w-full group-hover:bg-blue-700 transition-colors"
                >
                  View All Teachings
                  <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </CardContent>
            )}
          </Card>

          {/* Latest Blog Post */}
          <Card className="border-0 shadow-2xl hover:shadow-3xl transition-all duration-300 group overflow-hidden">
            <div className="bg-gradient-to-r from-green-600 to-green-700 p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <Badge className="bg-white/20 text-white border-white/30">
                  Latest Blog Post
                </Badge>
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-2xl font-bold mb-2">
                {content.latestBlog?.title || 'No Recent Blog Posts'}
              </h3>
              {content.latestBlog && (
                <div className="flex items-center gap-4 text-green-100">
                  <span className="flex items-center gap-1">
                    <User className="w-4 h-4" />
                    {content.latestBlog.author}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {formatDate(content.latestBlog.date)}
                  </span>
                </div>
              )}
            </div>
            
            {content.latestBlog && (
              <CardContent className="p-6">
                <p className="text-gray-600 mb-4 line-clamp-3">
                  {content.latestBlog.excerpt}
                </p>
                
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    {getFormatIcon(content.latestBlog.formats)}
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {content.latestBlog.category}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span className="flex items-center gap-1">
                      <Eye className="w-4 h-4" />
                      {content.latestBlog.views} views
                    </span>
                  </div>
                </div>
                
                <Button 
                  onClick={onNavigateToBlogs}
                  className="w-full bg-green-600 hover:bg-green-700 group-hover:bg-green-700 transition-colors"
                >
                  View All Blog Posts
                  <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </CardContent>
            )}
          </Card>
        </div>

        {/* Recent Content Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Recent Teachings */}
          {content.recentTeachings.slice(0, 2).map((teaching, index) => (
            <Card 
              key={`teaching-${teaching.id}`} 
              className={`border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer ${
                index === 0 ? 'transform scale-105 opacity-100' : 'opacity-80 hover:opacity-100'
              }`}
              onClick={onNavigateToTeachings}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between mb-2">
                  <Badge variant="outline" className="text-xs">Teaching</Badge>
                  <div className="flex gap-1">
                    {getFormatIcon(teaching.formats)}
                  </div>
                </div>
                <CardTitle className="text-lg line-clamp-2">{teaching.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 mb-2">{teaching.speaker}</p>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{formatDate(teaching.date)}</span>
                  <span>{teaching.downloads} downloads</span>
                </div>
              </CardContent>
            </Card>
          ))}

          {/* Recent Blog Posts */}
          {content.recentBlogs.slice(0, 2).map((blog, index) => (
            <Card 
              key={`blog-${blog.id}`} 
              className={`border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer ${
                index === 0 ? 'transform scale-105 opacity-100' : 'opacity-80 hover:opacity-100'
              }`}
              onClick={onNavigateToBlogs}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between mb-2">
                  <Badge variant="outline" className="text-xs">Blog Post</Badge>
                  <div className="flex gap-1">
                    {getFormatIcon(blog.formats)}
                  </div>
                </div>
                <CardTitle className="text-lg line-clamp-2">{blog.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 mb-2">{blog.author}</p>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{formatDate(blog.date)}</span>
                  <span>{blog.views} views</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Call to Action */}
        <div className="text-center mt-12">
          <div className="inline-flex gap-4">
            <Button 
              onClick={onNavigateToTeachings}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Explore All Teachings
            </Button>
            <Button 
              onClick={onNavigateToBlogs}
              variant="outline"
              className="border-green-600 text-green-600 hover:bg-green-600 hover:text-white"
            >
              Read All Blog Posts
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}