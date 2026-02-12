import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { X, Search, Play, Download, Calendar, User, Eye } from 'lucide-react';
import { ImageWithFallback } from './shared/ImageWithFallback';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface SearchResult {
  id: string;
  title: string;
  description: string;
  type: 'teaching' | 'blog';
  category: string;
  author?: string;
  speaker?: string;
  date: string;
  thumbnail?: string;
  downloads?: number;
  views?: number;
  mediaType?: 'video' | 'audio' | 'pdf';
}

interface SearchResultsProps {
  query: string;
  onClose: () => void;
  onSelectTeaching?: (id: string) => void;
  onSelectBlog?: (id: string) => void;
}

export function SearchResults({ query, onClose, onSelectTeaching, onSelectBlog }: SearchResultsProps) {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (query.trim()) {
      performSearch(query);
    }
  }, [query]);

  const performSearch = async (searchQuery: string) => {
    setLoading(true);
    try {
      // Search teachings
      const teachingsResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/teachings?search=${encodeURIComponent(searchQuery)}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      // Search blog posts
      const blogResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/blog`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const searchResults: SearchResult[] = [];

      if (teachingsResponse.ok) {
        const teachings = await teachingsResponse.json();
        const teachingResults = teachings.map((teaching: any) => ({
          id: teaching.id,
          title: teaching.title,
          description: teaching.description,
          type: 'teaching' as const,
          category: teaching.category,
          speaker: teaching.speaker,
          date: teaching.date,
          thumbnail: teaching.thumbnail,
          downloads: teaching.downloads,
          views: teaching.views,
          mediaType: teaching.type
        }));
        searchResults.push(...teachingResults);
      }

      if (blogResponse.ok) {
        const blogPosts = await blogResponse.json();
        const blogResults = blogPosts
          .filter((post: any) => 
            post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            post.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
            post.excerpt.toLowerCase().includes(searchQuery.toLowerCase())
          )
          .map((post: any) => ({
            id: post.id,
            title: post.title,
            description: post.excerpt,
            type: 'blog' as const,
            category: post.category,
            author: post.author,
            date: post.date,
            thumbnail: post.image
          }));
        searchResults.push(...blogResults);
      }

      // Sort by relevance (exact matches first, then partial matches)
      const sortedResults = searchResults.sort((a, b) => {
        const aExact = a.title.toLowerCase().includes(searchQuery.toLowerCase());
        const bExact = b.title.toLowerCase().includes(searchQuery.toLowerCase());
        if (aExact && !bExact) return -1;
        if (!aExact && bExact) return 1;
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      });

      setResults(sortedResults);
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'video':
        return 'bg-red-100 text-red-800';
      case 'audio':
        return 'bg-green-100 text-green-800';
      case 'pdf':
        return 'bg-blue-100 text-blue-800';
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

  const getCategoryColor = (category: string) => {
    switch (category.toLowerCase()) {
      case 'events':
        return 'bg-purple-100 text-purple-800';
      case 'teaching':
        return 'bg-blue-100 text-blue-800';
      case 'community':
        return 'bg-green-100 text-green-800';
      case 'youth':
        return 'bg-orange-100 text-orange-800';
      case 'missions':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleCardClick = (result: SearchResult) => {
    if (result.type === 'teaching' && onSelectTeaching) {
      onSelectTeaching(result.id);
    } else if (result.type === 'blog' && onSelectBlog) {
      onSelectBlog(result.id);
    }
  };

  return (
    <section className="py-16 bg-white min-h-screen">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Search Results
            </h1>
            <p className="text-xl text-gray-600">
              Results for "{query}"
              {!loading && (
                <span className="ml-2 text-gray-500">
                  ({results.length} result{results.length !== 1 ? 's' : ''})
                </span>
              )}
            </p>
          </div>
          <Button
            variant="outline"
            onClick={onClose}
            className="flex items-center"
          >
            <X className="w-4 h-4 mr-2" />
            Close Search
          </Button>
        </div>

        {/* Results */}
        {loading ? (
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
        ) : results.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-2xl font-semibold text-gray-900 mb-4">No results found</h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              We couldn't find any content matching "{query}". Try different keywords or browse our categories.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button onClick={onClose}>
                Browse All Content
              </Button>
              <Button variant="outline" onClick={() => window.location.reload()}>
                Try Different Search
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {results.map((result) => (
              <Card key={`${result.type}-${result.id}`} className="group hover:shadow-xl transition-all duration-300 border-0 shadow-md cursor-pointer" onClick={() => handleCardClick(result)}>
                {result.thumbnail && (
                  <div className="relative overflow-hidden rounded-t-lg">
                    <ImageWithFallback
                      src={result.thumbnail}
                      alt={result.title}
                      className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-4 left-4">
                      <Badge className={result.type === 'teaching' && result.mediaType 
                        ? getTypeColor(result.mediaType) 
                        : getCategoryColor(result.category)
                      }>
                        {result.type === 'teaching' ? (
                          <>
                            {result.mediaType === 'video' && <Play className="w-3 h-3 mr-1" />}
                            {result.mediaType === 'audio' && <Play className="w-3 h-3 mr-1" />}
                            {result.mediaType === 'pdf' && <Download className="w-3 h-3 mr-1" />}
                            <span className="capitalize">{result.mediaType}</span>
                          </>
                        ) : (
                          result.category
                        )}
                      </Badge>
                    </div>
                    <div className="absolute top-4 right-4">
                      <Badge variant="secondary" className="bg-white/90 text-gray-800">
                        {result.type === 'teaching' ? 'Teaching' : 'Blog'}
                      </Badge>
                    </div>
                  </div>
                )}

                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="outline" className="text-xs">
                      {result.category}
                    </Badge>
                    <div className="flex items-center text-xs text-gray-500">
                      <Calendar className="w-3 h-3 mr-1" />
                      {formatDate(result.date)}
                    </div>
                  </div>
                  <CardTitle className="text-xl leading-tight group-hover:text-blue-600 transition-colors">
                    {result.title}
                  </CardTitle>
                  <div className="flex items-center text-sm text-gray-600">
                    <User className="w-4 h-4 mr-1" />
                    {result.speaker || result.author}
                  </div>
                </CardHeader>

                <CardContent className="pb-4">
                  <p className="text-gray-600 text-sm leading-relaxed line-clamp-3">
                    {result.description}
                  </p>

                  {result.type === 'teaching' && result.views && result.downloads && (
                    <div className="flex items-center justify-between mt-4 text-xs text-gray-500">
                      <div className="flex items-center">
                        <Eye className="w-3 h-3 mr-1" />
                        {result.views.toLocaleString()} views
                      </div>
                      <div className="flex items-center">
                        <Download className="w-3 h-3 mr-1" />
                        {result.downloads.toLocaleString()} downloads
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2 w-full mt-4">
                    {result.type === 'teaching' ? (
                      <>
                        {(result.mediaType === 'video' || result.mediaType === 'audio') && (
                          <Button size="sm" className="flex-1">
                            <Play className="w-3 h-3 mr-1" />
                            Play
                          </Button>
                        )}
                        <Button size="sm" variant="outline" className="flex-1">
                          <Download className="w-3 h-3 mr-1" />
                          Download
                        </Button>
                      </>
                    ) : (
                      <Button size="sm" variant="outline" className="w-full">
                        Read More
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}