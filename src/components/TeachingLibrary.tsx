import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Search, Filter, Play, Download, Calendar, User, Eye, Grid, List, FileText, Volume2, Video, ExternalLink, Youtube } from 'lucide-react';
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

interface Teaching {
  id: string;
  title: string;
  description: string;
  speaker: string;
  date: string;
  theme: string;
  category: string;
  thumbnail: string;
  views: number;
  featured?: boolean;
  youtubeUrl?: string;
  formats?: {
    pdf?: {
      fileId: string;
      downloads: number;
    };
    audio?: {
      fileId: string;
      downloads: number;
    };
    video?: {
      fileId?: string;
      downloads?: number;
      youtubeUrl?: string;
    };
  };
}

interface TeachingLibraryProps {
  onViewTeaching?: (teachingId: string) => void;
}

export function TeachingLibrary({ onViewTeaching }: TeachingLibraryProps) {
  const [teachings, setTeachings] = useState<Teaching[]>([]);
  const [filteredTeachings, setFilteredTeachings] = useState<Teaching[]>([]);
  const [themes, setThemes] = useState<string[]>(['all']);
  const [categories, setCategories] = useState<string[]>(['all']);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTheme, setSelectedTheme] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);

  useEffect(() => {
    // Load itemsPerPage preference from localStorage
    const savedItemsPerPage = localStorage.getItem('teachingsItemsPerPage');
    if (savedItemsPerPage) {
      setItemsPerPage(Number(savedItemsPerPage));
    }
  }, []);

  useEffect(() => {
    fetchTeachings();
    fetchThemes();
    fetchCategories();
  }, []);

  useEffect(() => {
    filterTeachings();
    setCurrentPage(1); // Reset to first page when filters change
  }, [teachings, searchQuery, selectedTheme, selectedCategory, selectedType]);

  const fetchTeachings = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/teachings`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        // Filter out invalid teachings
        const validTeachings = data.filter((teaching: any) => {
          return teaching && 
                 teaching.title && teaching.title.trim().length >= 3 &&
                 teaching.description && teaching.description.trim().length >= 10 &&
                 teaching.speaker && teaching.speaker.trim().length >= 1 &&
                 teaching.theme && teaching.theme.trim().length >= 1 &&
                 teaching.category && teaching.category.trim().length >= 1 &&
                 teaching.date && !isNaN(new Date(teaching.date).getTime());
        });
        setTeachings(validTeachings);
      } else {
        // Fallback data
        const fallbackData = generateFallbackTeachings();
        setTeachings(fallbackData);
      }
    } catch (error) {
      console.error('Error fetching teachings:', error);
      const fallbackData = generateFallbackTeachings();
      setTeachings(fallbackData);
    } finally {
      setLoading(false);
    }
  };

  const fetchThemes = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/themes/teachings`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setThemes(['all', ...data]);
      } else {
        // Fallback themes
        setThemes(['all', 'Marriage', 'Wisdom', 'Foundation']);
      }
    } catch (error) {
      console.error('Error fetching themes:', error);
      // Fallback themes
      setThemes(['all', 'Marriage', 'Wisdom', 'Foundation']);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/categories/teachings`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setCategories(['all', ...data]);
      } else {
        // Fallback categories
        setCategories(['all', 'Faith Series', 'Prayer', 'Purpose', 'Worship']);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      // Fallback categories
      setCategories(['all', 'Faith Series', 'Prayer', 'Purpose', 'Worship']);
    }
  };

  const generateFallbackTeachings = (): Teaching[] => {
    // Return empty array - no hard-coded data
    return [];
  };

  const filterTeachings = () => {
    let filtered = [...teachings];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(teaching =>
        teaching.title?.toLowerCase().includes(query) ||
        teaching.description?.toLowerCase().includes(query) ||
        teaching.speaker?.toLowerCase().includes(query) ||
        teaching.category?.toLowerCase().includes(query) ||
        teaching.theme?.toLowerCase().includes(query)
      );
    }

    // Theme filter (primary filter)
    if (selectedTheme !== 'all') {
      filtered = filtered.filter(teaching => teaching.theme === selectedTheme);
    }

    // Category filter (secondary filter)
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(teaching => teaching.category === selectedCategory);
    }

    // Type filter - now checks if teaching has the specified format
    if (selectedType !== 'all') {
      filtered = filtered.filter(teaching => {
        return teaching.formats?.[selectedType as keyof typeof teaching.formats] !== undefined;
      });
    }

    setFilteredTeachings(filtered);
  };

  const handleDownload = async (teachingId: string, formatType: string, fileId?: string) => {
    try {
      if (fileId) {
        // Track the download for the specific file
        await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/files/${fileId}/download`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${publicAnonKey}`,
              'Content-Type': 'application/json',
            },
          }
        );
      }

      // Also track on the teaching level
      await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/teachings/${teachingId}/download`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ formatType })
        }
      );

      alert(`Downloading ${formatType.toUpperCase()} format`);
    } catch (error) {
      console.error('Error tracking download:', error);
      alert(`Downloading ${formatType.toUpperCase()} format`);
    }
  };

  const handleYouTubePlay = (youtubeUrl: string) => {
    const videoId = youtubeUrl.split('v=')[1]?.split('&')[0];
    if (videoId) {
      window.open(`https://www.youtube.com/watch?v=${videoId}`, '_blank');
    }
  };

  const getAvailableFormats = (teaching: Teaching) => {
    const formats = [];
    
    // Check both old structure (direct URLs) and new structure (nested formats)
    const hasVideo = teaching.youtubeUrl || teaching.formats?.video?.youtubeUrl || teaching.formats?.video?.fileId;
    const hasAudio = (teaching as any).audioUrl || teaching.formats?.audio;
    const hasPdf = (teaching as any).documentUrl || teaching.formats?.pdf;
    
    if (hasVideo) formats.push('video');
    if (hasAudio) formats.push('audio');
    if (hasPdf) formats.push('pdf');
    
    return formats;
  };

  const getTotalDownloads = (teaching: Teaching) => {
    let total = 0;
    if (teaching.formats?.pdf?.downloads) total += teaching.formats.pdf.downloads;
    if (teaching.formats?.audio?.downloads) total += teaching.formats.audio.downloads;
    if (teaching.formats?.video?.downloads) total += teaching.formats.video.downloads;
    // Fallback to teaching-level downloads if format-level downloads aren't available
    if (total === 0 && (teaching as any).downloads) total = (teaching as any).downloads;
    return total;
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

  const extractVideoId = (url: string): string | null => {
    if (!url) return null;
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  };

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'video':
        return <Video className="w-2.5 h-2.5" />;
      case 'audio':
        return <Volume2 className="w-2.5 h-2.5" />;
      case 'pdf':
        return <FileText className="w-2.5 h-2.5" />;
      default:
        return <Download className="w-2.5 h-2.5" />;
    }
  };

  const getFormatBadge = (format: string) => {
    switch (format) {
      case 'video':
        return (
          <Badge className="bg-red-100 text-red-800 text-[10px] px-1.5 py-0.5 h-auto">
            <Youtube className="w-2.5 h-2.5 mr-0.5" />
            Video
          </Badge>
        );
      case 'audio':
        return (
          <Badge className="bg-green-100 text-green-800 text-[10px] px-1.5 py-0.5 h-auto">
            <Volume2 className="w-2.5 h-2.5 mr-0.5" />
            Audio
          </Badge>
        );
      case 'pdf':
        return (
          <Badge className="bg-blue-100 text-blue-800 text-[10px] px-1.5 py-0.5 h-auto">
            <FileText className="w-2.5 h-2.5 mr-0.5" />
            PDF
          </Badge>
        );
      default:
        return null;
    }
  };

  const getFormatColor = (format: string) => {
    switch (format) {
      case 'video':
        return 'text-red-600 hover:text-red-700';
      case 'audio':
        return 'text-green-600 hover:text-green-700';
      case 'pdf':
        return 'text-blue-600 hover:text-blue-700';
      default:
        return 'text-gray-600 hover:text-gray-700';
    }
  };

  if (loading) {
    return (
      <section className="py-16 bg-white min-h-screen">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">Teaching Library</h1>
            <p className="text-xl text-gray-600">Access our complete collection of teachings</p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3, 4, 5, 6].map((i) => (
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

  return (
    <section className="py-8 sm:py-12 md:py-16 bg-white min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 mb-2 sm:mb-4">Teaching Library</h1>
          <p className="text-base sm:text-lg md:text-xl text-gray-600">Access our complete collection of teachings</p>
        </div>

        {/* Filters */}
        <div className="bg-gray-50 rounded-lg p-4 sm:p-6 mb-6 sm:mb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            {/* Search */}
            <div className="sm:col-span-2 lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search Teachings
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Theme Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Theme
              </label>
              <Select value={selectedTheme} onValueChange={setSelectedTheme}>
                <SelectTrigger className="touch-target">
                  <SelectValue placeholder="All Themes" />
                </SelectTrigger>
                <SelectContent>
                  {themes.map((theme) => (
                    <SelectItem key={theme} value={theme}>
                      {theme === 'all' ? 'All Themes' : theme}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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

            {/* Type Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type
              </label>
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger className="touch-target">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="video">Video</SelectItem>
                  <SelectItem value="audio">Audio</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* View Mode and Results */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mt-4 pt-4 border-t">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <div className="text-sm text-gray-600">
                Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filteredTeachings.length)}-{Math.min(currentPage * itemsPerPage, filteredTeachings.length)} of {filteredTeachings.length} {filteredTeachings.length !== teachings.length && `(filtered from ${teachings.length} total)`}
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
                    localStorage.setItem('teachingsItemsPerPage', value);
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
            <div className="flex items-center space-x-2">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className="touch-target"
                aria-label="Grid view"
              >
                <Grid className="w-4 h-4" />
                <span className="ml-2 hidden sm:inline">Grid</span>
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="touch-target"
                aria-label="List view"
              >
                <List className="w-4 h-4" />
                <span className="ml-2 hidden sm:inline">List</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Results */}
        {filteredTeachings.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No teachings found</h3>
            <p className="text-gray-600 mb-4">
              Try adjusting your search criteria or filters to find what you're looking for.
            </p>
            <Button onClick={() => {
              setSearchQuery('');
              setSelectedTheme('all');
              setSelectedCategory('all');
              setSelectedType('all');
            }}>
              Clear All Filters
            </Button>
          </div>
        ) : (
          <>
            <div className={viewMode === 'grid' 
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-8' 
              : 'space-y-4 sm:space-y-6'
            }>
              {filteredTeachings
                .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                .map((teaching) => (
              <Card key={teaching.id} className={`group hover:shadow-xl transition-all duration-300 border-0 shadow-md ${
                viewMode === 'list' ? 'flex flex-col sm:flex-row overflow-hidden' : ''
              }`}>
                <div className={`relative overflow-hidden ${
                  viewMode === 'list' ? 'w-full sm:w-64 flex-shrink-0' : 'rounded-t-lg'
                }`}>
                  {(teaching.thumbnail || teaching.youtubeUrl) && (
                    <ImageWithFallback
                      src={teaching.thumbnail || (teaching.youtubeUrl ? `https://img.youtube.com/vi/${extractVideoId(teaching.youtubeUrl)}/hqdefault.jpg` : '')}
                      alt={teaching.title}
                      className={`object-cover group-hover:scale-105 transition-transform duration-300 ${
                        viewMode === 'list' ? 'w-full h-48 sm:h-full' : 'w-full h-48'
                      }`}
                    />
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => onViewTeaching?.(teaching.id)}
                      className="bg-white/90 text-gray-900 hover:bg-white"
                    >
                      View
                    </Button>
                  </div>
                  {teaching.featured && (
                    <div className="absolute top-4 left-4">
                      <Badge className="bg-yellow-500 text-black font-medium">
                        Featured
                      </Badge>
                    </div>
                  )}
                  {/* Format Badges - Column Layout on Top Right of Image */}
                  <div className="absolute top-4 right-4">
                    <div className="flex flex-col gap-1">
                      {getAvailableFormats(teaching).map((format) => (
                        <div key={`${teaching.id}-badge-${format}`}>
                          {getFormatBadge(format)}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className={viewMode === 'list' ? 'flex flex-col flex-1' : ''}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <Badge key={`${teaching.id}-theme`} variant="outline" className="text-xs bg-blue-50 text-blue-700">
                          {teaching.theme}
                        </Badge>
                        <Badge key={`${teaching.id}-category`} variant="outline" className="text-xs">
                          {teaching.category}
                        </Badge>
                      </div>
                      <div className="flex items-center text-xs text-gray-500">
                        <Calendar className="w-3 h-3 mr-1" />
                        {formatDate(teaching.date)}
                      </div>
                    </div>
                    <CardTitle className="text-xl leading-tight group-hover:text-blue-600 transition-colors">
                      {teaching.title}
                    </CardTitle>
                    <div className="flex items-center text-sm text-gray-600">
                      <User className="w-4 h-4 mr-1" />
                      {teaching.speaker}
                    </div>
                  </CardHeader>

                  <CardContent className="pb-4 flex-1">
                    <p className="text-gray-600 text-sm leading-relaxed line-clamp-3">
                      {teaching.description}
                    </p>

                    <div className="flex items-center justify-between mt-4 text-xs text-gray-500">
                      <div className="flex items-center">
                        <Eye className="w-3 h-3 mr-1" />
                        {(teaching.views || 0).toLocaleString()} views
                      </div>
                      <div className="flex items-center">
                        <Download className="w-3 h-3 mr-1" />
                        {getTotalDownloads(teaching).toLocaleString()} downloads
                      </div>
                    </div>
                  </CardContent>
                </div>
              </Card>
                ))}
            
          </div>

          {/* Pagination */}
          {filteredTeachings.length > itemsPerPage && (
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
                  
                  {Array.from({ length: Math.ceil(filteredTeachings.length / itemsPerPage) }, (_, i) => i + 1)
                    .filter(page => {
                      const totalPages = Math.ceil(filteredTeachings.length / itemsPerPage);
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
                        const totalPages = Math.ceil(filteredTeachings.length / itemsPerPage);
                        if (currentPage < totalPages) {
                          setCurrentPage(currentPage + 1);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                      }}
                      className={currentPage === Math.ceil(filteredTeachings.length / itemsPerPage) ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </>
        )}
      </div>
    </section>
  );
}