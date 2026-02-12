import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { 
  Calendar, 
  User, 
  ArrowRight, 
  Clock, 
  Eye,
  FileText,
  Youtube,
  Image as ImageIcon,
  Search
} from 'lucide-react';
import { ImageWithFallback } from './shared/ImageWithFallback';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { 
  Pagination, 
  PaginationContent, 
  PaginationItem, 
  PaginationLink, 
  PaginationPrevious, 
  PaginationNext, 
  PaginationEllipsis 
} from './ui/pagination';

interface BlogPost {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  author: string;
  date: string;
  category: string;
  featured: boolean;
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
}

interface BlogSectionProps {
  fullView?: boolean;
  onViewAll?: () => void;
  onViewBlog?: (blogId: string) => void;
}

export function BlogSection({ fullView = false, onViewAll, onViewBlog }: BlogSectionProps) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<string[]>(['all']);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);

  useEffect(() => {
    // Load itemsPerPage preference from localStorage
    const savedItemsPerPage = localStorage.getItem('blogItemsPerPage');
    if (savedItemsPerPage) {
      setItemsPerPage(Number(savedItemsPerPage));
    }
  }, []);

  useEffect(() => {
    fetchBlogPosts();
    fetchCategories();
  }, []);

  useEffect(() => {
    filterPosts();
    setCurrentPage(1); // Reset to first page when filters change
  }, [posts, searchQuery, selectedCategory]);

  const fetchBlogPosts = async () => {
    try {
      if (!projectId) {
        console.error('BlogSection: Project ID is missing');
        setPosts(getFallbackBlogPosts());
        setLoading(false);
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/blog${fullView ? '' : '/published'}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'apikey': publicAnonKey,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log(`BlogSection: Fetched ${data.length} blog posts from ${fullView ? '/blog' : '/blog/published'}`);
        // Ensure data has proper format structure
        const processedData = data.map((post: any) => ({
          ...post,
          formats: post.formats || {
            hasVideo: !!post.youtubeUrl,
            hasDocument: !!post.attachments?.length
          },
          attachments: post.attachments || []
        }));
        setPosts(processedData);
      } else {
        console.error(`BlogSection: Failed to fetch blog posts, status: ${response.status}`);
        // Set fallback data
        setPosts(getFallbackBlogPosts());
      }
    } catch (error) {
      console.error('BlogSection: Error fetching blog posts:', error);
      // Set fallback data
      setPosts(getFallbackBlogPosts());
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      if (!projectId) return;

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/categories/blog`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'apikey': publicAnonKey,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setCategories(['all', ...data]);
      } else {
        // Fallback categories
        setCategories(['all', 'Events', 'Teaching', 'Community', 'Youth Ministry', 'Prayer', 'Testimonies', 'Devotional']);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      // Fallback categories
      setCategories(['all', 'Events', 'Teaching', 'Community', 'Youth Ministry', 'Prayer', 'Testimonies', 'Devotional']);
    }
  };

  const filterPosts = () => {
    let filtered = [...posts];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(post =>
        post.title.toLowerCase().includes(query) ||
        post.excerpt.toLowerCase().includes(query) ||
        post.content.toLowerCase().includes(query) ||
        post.author.toLowerCase().includes(query) ||
        post.category.toLowerCase().includes(query) ||
        post.tags?.some(tag => tag.toLowerCase().includes(query))
      );
    }

    // Category filter
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(post => post.category === selectedCategory);
    }

    setFilteredPosts(filtered);
  };

  const getFallbackBlogPosts = (): BlogPost[] => {
    // Return empty array - no hard-coded data
    return [];
  };

  const extractVideoId = (url: string): string | null => {
    if (!url) return null;
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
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

  const getCategoryColor = (category: string) => {
    switch (category.toLowerCase()) {
      case 'events':
      case 'announcements':
        return 'bg-purple-100 text-purple-800';
      case 'teaching':
        return 'bg-blue-100 text-blue-800';
      case 'community':
        return 'bg-green-100 text-green-800';
      case 'youth ministry':
        return 'bg-orange-100 text-orange-800';
      case 'prayer':
        return 'bg-red-100 text-red-800';
      case 'testimonies':
        return 'bg-yellow-100 text-yellow-800';
      case 'devotional':
        return 'bg-indigo-100 text-indigo-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getFormatIcons = (formats: BlogPost['formats'], post: BlogPost) => {
    const icons = [];
    
    if (formats?.hasVideo && post.youtubeUrl) {
      icons.push(
        <Badge key="video" className="bg-red-100 text-red-800 text-[10px] px-1.5 py-0.5 h-auto">
          <Youtube className="w-2.5 h-2.5 mr-0.5" />
          Video
        </Badge>
      );
    }
    
    if (formats?.hasDocument && post.attachments?.some(a => a.formatType === 'document')) {
      icons.push(
        <Badge key="document" className="bg-blue-100 text-blue-800 text-[10px] px-1.5 py-0.5 h-auto">
          <FileText className="w-2.5 h-2.5 mr-0.5" />
          PDF
        </Badge>
      );
    }
    
    if (post.image) {
      icons.push(
        <Badge key="image" className="bg-purple-100 text-purple-800 text-[10px] px-1.5 py-0.5 h-auto">
          <ImageIcon className="w-2.5 h-2.5 mr-0.5" />
          Image
        </Badge>
      );
    }
    
    return icons;
  };

  const handleReadMore = (post: BlogPost) => {
    if (onViewBlog) {
      onViewBlog(post.id);
    } else {
      // Fallback - could open in new tab or show content
      console.log('Viewing blog post:', post.title);
    }
  };

  const displayPosts = fullView 
    ? filteredPosts.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
    : posts.slice(0, 4);
  const featuredPost = !fullView ? posts.find(post => post.featured) : null; // Only show featured section on homepage

  if (loading) {
    return (
      <section className={`py-16 ${fullView ? 'bg-white min-h-screen' : 'bg-white'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className={`${fullView ? 'text-4xl' : 'text-3xl md:text-4xl'} font-bold text-gray-900 mb-4`}>
              {fullView ? 'Ministry Blog' : 'Latest Updates'}
            </h2>
            <p className="text-xl text-gray-600">
              {fullView ? 'Stay connected with our ministry updates and announcements' : 'Stay informed about upcoming events and ministry news'}
            </p>
          </div>
          
          <div className={fullView ? 'space-y-8' : 'grid md:grid-cols-2 lg:grid-cols-4 gap-6'}>
            {[1, 2, 3, 4, 5, 6].slice(0, fullView ? 6 : 4).map((i) => (
              <Card key={i} className="animate-pulse">
                <div className="w-full h-48 bg-gray-300 rounded-t-lg"></div>
                <CardHeader>
                  <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-300 rounded w-1/2"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="h-3 bg-gray-300 rounded"></div>
                    <div className="h-3 bg-gray-300 rounded w-2/3"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (posts.length === 0) {
    return (
      <section className={`py-16 ${fullView ? 'bg-white min-h-screen' : 'bg-white'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className={`${fullView ? 'text-4xl' : 'text-3xl md:text-4xl'} font-bold text-gray-900 mb-4`}>
              {fullView ? 'Ministry Blog' : 'Latest Updates'}
            </h2>
            <p className="text-xl text-gray-600 mb-8">
              No blog posts available yet. Check back soon for updates!
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={`py-8 sm:py-12 md:py-16 ${fullView ? 'bg-white min-h-screen' : 'bg-white'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className={`${fullView ? 'text-2xl sm:text-3xl md:text-4xl' : 'text-2xl sm:text-3xl md:text-4xl'} font-bold text-gray-900 mb-3 sm:mb-4`}>
            {fullView ? 'Ministry Blog' : 'Latest Updates'}
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-gray-600 px-4">
            {fullView ? 'Stay connected with our ministry updates and announcements' : 'Stay informed about upcoming events and ministry news'}
          </p>
        </div>

        {/* Filters (Full View Only) */}
        {fullView && (
          <div className="bg-gray-50 rounded-lg p-4 sm:p-6 mb-6 sm:mb-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              {/* Search */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Search Blog Posts
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    type="text"
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 touch-target"
                  />
                </div>
              </div>

              {/* Category Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="touch-target">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category === 'all' ? 'All Categories' : category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Results */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mt-4 pt-4 border-t">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <div className="text-sm text-gray-600">
                  Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filteredPosts.length)}-{Math.min(currentPage * itemsPerPage, filteredPosts.length)} of {filteredPosts.length} {filteredPosts.length !== posts.length && `(filtered from ${posts.length} total)`}
                </div>
                {/* Items Per Page Selector */}
                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-600 whitespace-nowrap">Show:</label>
                  <Select 
                    value={itemsPerPage.toString()} 
                    onValueChange={(value) => {
                      const newValue = Number(value);
                      setItemsPerPage(newValue);
                      setCurrentPage(1); // Reset to first page
                      localStorage.setItem('blogItemsPerPage', value);
                    }}
                  >
                    <SelectTrigger className="w-[100px] h-8 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="12">12</SelectItem>
                      <SelectItem value="24">24</SelectItem>
                      <SelectItem value="48">48</SelectItem>
                      <SelectItem value="96">96</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {(searchQuery || selectedCategory !== 'all') && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }}
                  className="touch-target"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </div>
        )}

        {/* No Results Message (Full View Only) */}
        {fullView && filteredPosts.length === 0 && posts.length > 0 && (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No blog posts found</h3>
            <p className="text-gray-600 mb-4">
              Try adjusting your search criteria or filters to find what you're looking for.
            </p>
            <Button onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
            }}>
              Clear All Filters
            </Button>
          </div>
        )}

        {/* Featured Post (Full View Only) */}
        {fullView && featuredPost && filteredPosts.length > 0 && (
          <Card className="mb-12 overflow-hidden shadow-xl border-0">
            <div className={`grid ${(featuredPost.image || featuredPost.youtubeUrl) ? 'lg:grid-cols-2' : 'lg:grid-cols-1'}`}>
              {/* Only show image if there's a custom image or YouTube URL */}
              {(featuredPost.image || featuredPost.youtubeUrl) && (
                <div className="relative">
                  <ImageWithFallback
                    src={featuredPost.image || (featuredPost.youtubeUrl ? `https://img.youtube.com/vi/${extractVideoId(featuredPost.youtubeUrl)}/hqdefault.jpg` : '')}
                    alt={featuredPost.title}
                    className="w-full h-64 lg:h-full object-cover"
                  />
                  <div className="absolute top-4 left-4">
                    <Badge className="bg-yellow-500 text-black">
                      Featured
                    </Badge>
                  </div>
                  <div className="absolute top-4 right-4 flex gap-1">
                    {getFormatIcons(featuredPost.formats, featuredPost)}
                  </div>
                </div>
              )}
              <div className="p-8 flex flex-col justify-center">
                <div className="flex items-center space-x-4 mb-4">
                  <Badge className={getCategoryColor(featuredPost.category)}>
                    {featuredPost.category}
                  </Badge>
                  <div className="flex items-center text-sm text-gray-500">
                    <Calendar className="w-4 h-4 mr-1" />
                    {formatDate(featuredPost.date)}
                  </div>
                </div>
                <h3 className="text-3xl font-bold text-gray-900 mb-4">
                  {featuredPost.title}
                </h3>
                <p className="text-gray-600 text-lg leading-relaxed mb-6">
                  {featuredPost.excerpt}
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <div className="flex items-center">
                      <User className="w-4 h-4 mr-1" />
                      {featuredPost.author}
                    </div>
                    <div className="flex items-center">
                      <Eye className="w-4 h-4 mr-1" />
                      {featuredPost.views} views
                    </div>
                  </div>
                  <Button onClick={() => handleReadMore(featuredPost)}>
                    Read More
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Blog Posts Grid */}
        {((fullView && filteredPosts.length > 0) || !fullView) && (
          <>
            <div className={fullView ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-8' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6'}>
              {displayPosts.map((post) => (
            <Card key={post.id} className="group hover:shadow-xl transition-all duration-300 border-0 shadow-md overflow-hidden">
              {/* Only show image if there's a custom image or YouTube URL */}
              {(post.image || post.youtubeUrl) && (
                <div className="relative">
                  <ImageWithFallback
                    src={post.image || (post.youtubeUrl ? `https://img.youtube.com/vi/${extractVideoId(post.youtubeUrl)}/hqdefault.jpg` : '')}
                    alt={post.title}
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-4 left-4">
                    <Badge className={getCategoryColor(post.category)}>
                      {post.category}
                    </Badge>
                  </div>
                  <div className="absolute top-4 right-4 flex gap-1">
                    {getFormatIcons(post.formats, post)}
                  </div>
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleReadMore(post)}
                      className="bg-white/90 text-gray-900 hover:bg-white"
                    >
                      Read More
                    </Button>
                  </div>
                </div>
              )}

              <CardHeader className="pb-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center text-xs text-gray-500">
                    <Calendar className="w-3 h-3 mr-1" />
                    {formatDate(post.date)}
                  </div>
                  <div className="flex items-center text-xs text-gray-500">
                    <Eye className="w-3 h-3 mr-1" />
                    {post.views} views
                  </div>
                </div>
                <CardTitle className="text-xl leading-tight group-hover:text-blue-600 transition-colors">
                  {post.title}
                </CardTitle>
                <div className="flex items-center text-sm text-gray-600">
                  <User className="w-4 h-4 mr-1" />
                  {post.author}
                </div>
              </CardHeader>

              <CardContent className="pb-6">
                <p className="text-gray-600 text-sm leading-relaxed line-clamp-3">
                  {post.excerpt}
                </p>
                <Button 
                  variant="ghost" 
                  className="w-full mt-4 justify-between group-hover:bg-blue-50 group-hover:text-blue-600"
                  onClick={() => handleReadMore(post)}
                >
                  Read More
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </CardContent>
            </Card>
              ))}
            </div>

            {/* Pagination (Full View Only) */}
            {fullView && filteredPosts.length > itemsPerPage && (
              <div className="mt-8 flex justify-center">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious 
                        onClick={(e) => {
                          e.preventDefault();
                          if (currentPage > 1) {
                            setCurrentPage(currentPage - 1);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }
                        }}
                        className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                      />
                    </PaginationItem>
                    
                    {Array.from({ length: Math.ceil(filteredPosts.length / itemsPerPage) }, (_, i) => i + 1)
                      .filter(page => {
                        const totalPages = Math.ceil(filteredPosts.length / itemsPerPage);
                        // Show first page, last page, current page, and pages around current
                        if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                          return true;
                        }
                        return false;
                      })
                      .map((page, index, array) => {
                        // Add ellipsis between non-consecutive pages
                        const prevPage = array[index - 1];
                        const showEllipsis = prevPage && page - prevPage > 1;
                        
                        const items = [];
                        
                        if (showEllipsis) {
                          items.push(
                            <PaginationItem key={`ellipsis-${page}`}>
                              <PaginationEllipsis />
                            </PaginationItem>
                          );
                        }
                        
                        items.push(
                          <PaginationItem key={`page-${page}`}>
                            <PaginationLink
                              onClick={(e) => {
                                e.preventDefault();
                                setCurrentPage(page);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              isActive={currentPage === page}
                              className="cursor-pointer"
                            >
                              {page}
                            </PaginationLink>
                          </PaginationItem>
                        );
                        
                        return items;
                      })}

                    <PaginationItem>
                      <PaginationNext 
                        onClick={(e) => {
                          e.preventDefault();
                          const totalPages = Math.ceil(filteredPosts.length / itemsPerPage);
                          if (currentPage < totalPages) {
                            setCurrentPage(currentPage + 1);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }
                        }}
                        className={currentPage === Math.ceil(filteredPosts.length / itemsPerPage) ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </>
        )}

        {/* View All Button (Preview Mode Only) */}
        {!fullView && onViewAll && posts.length > 4 && (
          <div className="text-center mt-12">
            <Button size="lg" variant="outline" onClick={onViewAll} className="px-8">
              View All Posts
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}