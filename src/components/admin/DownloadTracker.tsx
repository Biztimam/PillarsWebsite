import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Badge } from '../ui/badge';
import { CustomPagination } from '../ui/custom-pagination';
import { 
  Download,
  Eye,
  Search,
  Calendar,
  TrendingUp,
  FileText,
  Video,
  Music,
  Image,
  Filter,
  SortDesc,
  BarChart3,
  RefreshCw,
  Loader2
} from 'lucide-react';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { useAdminAuth } from '../../utils/adminAuth';

interface TeachingWithDownloads {
  id: string;
  title: string;
  speaker: string;
  category: string;
  theme: string;
  date: string;
  thumbnail: string;
  totalDownloads: number;
  views: number;
  formatDownloads: {
    pdf: number;
    audio: number;
    video: number;
  };
  recentDownloads: number;
  downloadRate: string;
}

interface OverallStats {
  totalTeachings: number;
  totalDownloads: number;
  totalViews: number;
  averageDownloadsPerTeaching: string;
  mostDownloaded: TeachingWithDownloads | null;
  recentDownloads: number;
}

interface DownloadTrackerProps {
  onClose: () => void;
}

export function DownloadTracker({ onClose }: DownloadTrackerProps) {
  const [teachings, setTeachings] = useState<TeachingWithDownloads[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [themeFilter, setThemeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('downloads');
  const [overallStats, setOverallStats] = useState<OverallStats>({
    totalTeachings: 0,
    totalDownloads: 0,
    totalViews: 0,
    averageDownloadsPerTeaching: '0',
    mostDownloaded: null,
    recentDownloads: 0
  });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const { getAccessToken } = useAdminAuth();

  useEffect(() => {
    fetchTeachingsWithDownloads();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchTeachingsWithDownloads, 30000);
    return () => clearInterval(interval);
  }, []);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, categoryFilter, themeFilter, sortBy]);

  const fetchTeachingsWithDownloads = async () => {
    try {
      const token = await getAccessToken();
      if (!token) {
        console.error('No access token available');
        setLoading(false);
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/download-tracking`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const contentType = response.headers.get('content-type');
        
        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.json();
          console.error('Failed to fetch download data:', errorData.error || 'Unknown error');
        } else {
          const text = await response.text();
          console.error('Non-JSON response while fetching download data:', text);
          console.error(`Server error (${response.status}): ${response.statusText}`);
        }
        
        setLoading(false);
        return;
      }

      const data = await response.json();
      
      // Log the received data for debugging
      console.log('Download Tracking Data Received:', {
        teachingsCount: data.teachings?.length || 0,
        statsReceived: data.stats,
        totalDownloads: data.stats?.totalDownloads,
        totalViews: data.stats?.totalViews
      });
      
      setTeachings(data.teachings || []);
      
      // If backend stats are not available, calculate from teachings data
      if (!data.stats || data.stats.totalDownloads === undefined) {
        const calculatedTotalDownloads = (data.teachings || []).reduce(
          (sum: number, t: TeachingWithDownloads) => sum + (t.totalDownloads || 0), 
          0
        );
        const calculatedTotalViews = (data.teachings || []).reduce(
          (sum: number, t: TeachingWithDownloads) => sum + (t.views || 0), 
          0
        );
        
        console.log('Using calculated stats:', {
          calculatedTotalDownloads,
          calculatedTotalViews
        });
        
        setOverallStats({
          totalTeachings: data.teachings?.length || 0,
          totalDownloads: calculatedTotalDownloads,
          totalViews: calculatedTotalViews,
          averageDownloadsPerTeaching: data.teachings?.length > 0 
            ? (calculatedTotalDownloads / data.teachings.length).toFixed(1)
            : '0',
          mostDownloaded: null,
          recentDownloads: 0
        });
      } else {
        setOverallStats(data.stats);
      }
    } catch (error) {
      console.error('Error fetching download data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'video':
        return Video;
      case 'audio':
        return Music;
      case 'pdf':
      case 'document':
        return FileText;
      case 'image':
        return Image;
      default:
        return FileText;
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Date not available';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return 'Date not available';
    }
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'video':
        return 'bg-blue-100 text-blue-800';
      case 'audio':
        return 'bg-purple-100 text-purple-800';
      case 'pdf':
      case 'document':
        return 'bg-red-100 text-red-800';
      case 'image':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const calculateDownloadRate = (downloads: number, views: number) => {
    if (views === 0) return 0;
    return ((downloads / views) * 100).toFixed(1);
  };

  const getPrimaryType = (teaching: TeachingWithDownloads): string => {
    const { pdf, audio, video } = teaching.formatDownloads;
    if (video >= pdf && video >= audio) return 'video';
    if (audio >= pdf && audio >= video) return 'audio';
    if (pdf >= audio && pdf >= video) return 'pdf';
    return 'pdf';
  };

  const filteredTeachings = teachings.filter(teaching => {
    const matchesSearch = searchQuery === '' || 
      teaching.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      teaching.speaker?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      teaching.category?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = categoryFilter === 'all' || 
      teaching.category?.toLowerCase() === categoryFilter.toLowerCase();
    
    const matchesTheme = themeFilter === 'all' || teaching.theme?.toLowerCase() === themeFilter.toLowerCase();
    
    return matchesSearch && matchesCategory && matchesTheme;
  });

  const sortedTeachings = [...filteredTeachings].sort((a, b) => {
    switch (sortBy) {
      case 'downloads':
        return b.totalDownloads - a.totalDownloads;
      case 'views':
        return b.views - a.views;
      case 'downloadRate':
        const rateA = parseFloat(calculateDownloadRate(a.totalDownloads, a.views).toString());
        const rateB = parseFloat(calculateDownloadRate(b.totalDownloads, b.views).toString());
        return rateB - rateA;
      case 'newest':
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      case 'title':
        return a.title.localeCompare(b.title);
      default:
        return 0;
    }
  });

  // Calculate real-time stats from filtered teachings (FOR TABLE SUMMARY ONLY)
  // The top cards should show GLOBAL stats
  const filteredDownloads = sortedTeachings.reduce((sum, t) => sum + t.totalDownloads, 0);
  
  // Use overallStats for global counters to show "real live data" regardless of filters
  const globalTotalDownloads = overallStats.totalDownloads;
  const globalTotalViews = overallStats.totalViews;
  const globalAvgDownloadRate = globalTotalViews > 0 
    ? ((globalTotalDownloads / globalTotalViews) * 100).toFixed(1) 
    : '0.0';

  // Pagination calculations
  const totalPages = Math.ceil(sortedTeachings.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedTeachings = sortedTeachings.slice(startIndex, endIndex);

  const uniqueCategories = Array.from(new Set(teachings.map(t => t.category).filter(Boolean)));
  const categories = ['all', ...uniqueCategories.filter(c => c.toLowerCase() !== 'all')];
  
  const uniqueThemes = Array.from(new Set(teachings.map(t => t.theme).filter(Boolean)));
  const themes = ['all', ...uniqueThemes.filter(t => t.toLowerCase() !== 'all')];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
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
    );
  }

  return (
    <div className="space-y-6">
      {/* Header - Removed to prevent duplicate title */}

      {/* Summary Stats - Real-time calculations */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-blue-800">Total Downloads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-900">{globalTotalDownloads.toLocaleString()}</div>
            <div className="text-sm text-blue-700">Across all content</div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-green-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-green-800">Total Views</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-900">{globalTotalViews.toLocaleString()}</div>
            <div className="text-sm text-green-700">All time views</div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-purple-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-purple-800">Avg Download Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-900">{globalAvgDownloadRate}%</div>
            <div className="text-sm text-purple-700">Views to downloads</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Filter & Search
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search teachings..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="flex flex-col gap-1">
              <span className="text-xs text-gray-500 ml-1">Theme</span>
              <Select value={themeFilter} onValueChange={setThemeFilter}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Select Theme" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Themes</SelectItem>
                  {themes.filter(t => t !== 'all').map(theme => (
                    <SelectItem key={theme} value={theme}>
                      {theme.charAt(0).toUpperCase() + theme.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex flex-col gap-1">
              <span className="text-xs text-gray-500 ml-1">Category</span>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.filter(c => c !== 'all').map(category => (
                    <SelectItem key={category} value={category}>
                      {category.charAt(0).toUpperCase() + category.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex flex-col gap-1">
              <span className="text-xs text-gray-500 ml-1">Sort</span>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                <SelectItem value="downloads">Most Downloaded</SelectItem>
                <SelectItem value="views">Most Viewed</SelectItem>
                <SelectItem value="downloadRate">Best Download Rate</SelectItem>
                <SelectItem value="newest">Newest First</SelectItem>
                <SelectItem value="title">Title A-Z</SelectItem>
              </SelectContent>
            </Select>
          </div>
          </div>
        </CardContent>
      </Card>

      {/* Teachings List */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center">
              <BarChart3 className="w-5 h-5 mr-2" />
              Download Statistics
            </span>
            <Badge variant="outline">{sortedTeachings.length} items</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {paginatedTeachings.length === 0 ? (
            <div className="text-center py-12">
              <Download className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No content found</h3>
              <p className="text-gray-600">
                {searchQuery ? 'Try adjusting your search or filters' : 'No content available'}
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {paginatedTeachings.map((teaching, index) => {
                  const primaryType = getPrimaryType(teaching);
                  const TypeIcon = getTypeIcon(primaryType);
                  const downloadRate = calculateDownloadRate(teaching.totalDownloads, teaching.views);
                  const globalIndex = startIndex + index;
                  
                  return (
                    <div key={teaching.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-800 rounded-full font-bold text-sm">
                          {globalIndex + 1}
                        </div>
                        
                        <div className="flex-shrink-0">
                          <TypeIcon className="w-8 h-8 text-gray-400" />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-sm font-medium text-gray-900 truncate">
                              {teaching.title}
                            </h3>
                            <Badge className={getTypeColor(primaryType)} variant="secondary">
                              {primaryType.toUpperCase()}
                            </Badge>
                          </div>
                          
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {formatDate(teaching.date)}
                            </span>
                            <span>{teaching.speaker}</span>
                            <Badge variant="outline" className="text-xs">
                              {teaching.category}
                            </Badge>
                            <Badge variant="outline" className="text-xs bg-blue-50">
                              {teaching.theme}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-6 text-sm">
                        <div className="text-center">
                          <div className="flex items-center gap-1 text-blue-600 font-bold">
                            <Download className="w-4 h-4" />
                            {teaching.totalDownloads.toLocaleString()}
                          </div>
                          <div className="text-xs text-gray-500">Downloads</div>
                        </div>
                        
                        <div className="text-center">
                          <div className="flex items-center gap-1 text-green-600 font-bold">
                            <Eye className="w-4 h-4" />
                            {teaching.views.toLocaleString()}
                          </div>
                          <div className="text-xs text-gray-500">Views</div>
                        </div>
                        
                        <div className="text-center">
                          <div className="flex items-center gap-1 text-purple-600 font-bold">
                            <TrendingUp className="w-4 h-4" />
                            {downloadRate}%
                          </div>
                          <div className="text-xs text-gray-500">Rate</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Custom Pagination */}
              <CustomPagination
                currentPage={currentPage}
                totalItems={sortedTeachings.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={setItemsPerPage}
                pageSizeOptions={[10, 20, 50, 100]}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}