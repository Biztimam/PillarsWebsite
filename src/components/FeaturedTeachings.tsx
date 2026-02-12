import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { 
  Play, 
  Download, 
  Calendar, 
  User, 
  Eye, 
  Video,
  Music,
  FileText,
  Youtube
} from 'lucide-react';
import { ImageWithFallback } from './shared/ImageWithFallback';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { toast } from 'sonner@2.0.3';

interface Teaching {
  id: string;
  title: string;
  description: string;
  speaker: string;
  date: string;
  category: string;
  thumbnail?: string;
  youtubeUrl?: string;
  audioUrl?: string;
  documentUrl?: string;
  formats: {
    hasVideo: boolean;
    hasAudio: boolean;
    hasPdf: boolean;
  };
  downloads: number;
  views: number;
  featured: boolean;
  tags: string[];
}

interface FeaturedTeachingsProps {
  onViewTeaching?: (teachingId: string) => void;
  onNavigateToTeachings?: () => void;
}

export function FeaturedTeachings({ onViewTeaching, onNavigateToTeachings }: FeaturedTeachingsProps) {
  const [teachings, setTeachings] = useState<Teaching[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    fetchFeaturedTeachings();
  }, []);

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

  const fetchFeaturedTeachings = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/teachings/featured`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        // Filter out invalid teachings and ensure data has proper format
        const validTeachings = data.filter((teaching: any) => {
          return teaching && 
                 teaching.title && teaching.title.trim().length >= 3 &&
                 teaching.description && teaching.description.trim().length >= 10 &&
                 teaching.speaker && teaching.speaker.trim().length >= 1 &&
                 teaching.theme && teaching.theme.trim().length >= 1 &&
                 teaching.category && teaching.category.trim().length >= 1 &&
                 teaching.date && !isNaN(new Date(teaching.date).getTime());
        });
        
        const processedData = validTeachings.map((teaching: any) => ({
          ...teaching,
          formats: teaching.formats || {
            hasVideo: !!teaching.youtubeUrl,
            hasAudio: !!teaching.audioUrl,
            hasPdf: !!teaching.documentUrl
          }
        }));
        setTeachings(processedData);
      } else {
        // Fallback to all teachings if no featured endpoint
        const allResponse = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/teachings`,
          {
            headers: {
              'Authorization': `Bearer ${publicAnonKey}`,
              'Content-Type': 'application/json',
            },
          }
        );
        
        if (allResponse.ok) {
          const allData = await allResponse.json();
          // Ensure data has proper format and add default formats if missing
          const processedData = allData.slice(0, 4).map((teaching: any) => ({
            ...teaching,
            formats: teaching.formats || {
              hasVideo: !!teaching.youtubeUrl,
              hasAudio: !!teaching.audioUrl,
              hasPdf: !!teaching.documentUrl
            }
          }));
          setTeachings(processedData);
        } else {
          // Use fallback data if both API calls fail
          setTeachings(getFallbackTeachings());
        }
      }
    } catch (error) {
      console.error('Error fetching featured teachings:', error);
      // Use fallback data if there's a network error
      setTeachings(getFallbackTeachings());
    } finally {
      setLoading(false);
    }
  };

  const getFallbackTeachings = (): Teaching[] => {
    // Return empty array - no hard-coded data
    return [];
  };

  const handleDownload = async (teaching: Teaching, type: 'audio' | 'document') => {
    const url = type === 'audio' ? teaching.audioUrl : teaching.documentUrl;
    if (!url) {
      toast.error('Download not available');
      return;
    }

    setDownloading(`${teaching.id}-${type}`);
    try {
      // Track download
      await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/teachings/${teaching.id}/download`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ type })
        }
      );

      // Open download
      window.open(url, '_blank');
      
      // Update local count
      setTeachings(prev => prev.map(t => 
        t.id === teaching.id ? { ...t, downloads: t.downloads + 1 } : t
      ));
      
      toast.success(`Download started`);
    } catch (error) {
      console.error('Error downloading:', error);
      toast.error('Download failed');
    } finally {
      setDownloading(null);
    }
  };

  const handlePlay = (teaching: Teaching) => {
    if (teaching.youtubeUrl) {
      window.open(teaching.youtubeUrl, '_blank');
    } else if (teaching.audioUrl) {
      window.open(teaching.audioUrl, '_blank');
    } else {
      toast.error('No media available to play');
    }
  };

  const getFormatIcons = (formats: Teaching['formats'], teaching: Teaching) => {
    const icons = [];
    
    // Add null checks for formats
    if (formats?.hasVideo && teaching.youtubeUrl) {
      icons.push(
        <Badge key="video" className="bg-red-100 text-red-800 text-[10px] px-1.5 py-0.5 h-auto">
          <Youtube className="w-2.5 h-2.5 mr-0.5" />
          Video
        </Badge>
      );
    }
    
    if (formats?.hasAudio && teaching.audioUrl) {
      icons.push(
        <Badge key="audio" className="bg-green-100 text-green-800 text-[10px] px-1.5 py-0.5 h-auto">
          <Music className="w-2.5 h-2.5 mr-0.5" />
          Audio
        </Badge>
      );
    }
    
    if (formats?.hasPdf && teaching.documentUrl) {
      icons.push(
        <Badge key="pdf" className="bg-blue-100 text-blue-800 text-[10px] px-1.5 py-0.5 h-auto">
          <FileText className="w-2.5 h-2.5 mr-0.5" />
          PDF
        </Badge>
      );
    }
    
    return icons;
  };

  if (loading) {
    return (
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Featured Teachings
            </h2>
            <p className="text-xl text-gray-600">
              Discover our most popular and impactful messages
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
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

  if (teachings.length === 0) {
    return (
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Featured Teachings
            </h2>
            <p className="text-xl text-gray-600 mb-8">
              No featured teachings available yet. Check back soon!
            </p>
            {onNavigateToTeachings && (
              <Button onClick={onNavigateToTeachings} size="lg">
                View All Teachings
              </Button>
            )}
          </div>
        </div>
      </section>
    );
  }

  // Determine which teachings to display
  const displayedTeachings = showAll ? teachings : teachings.slice(0, 4);
  const hasMoreTeachings = teachings.length > 4;

  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Featured Teachings
          </h2>
          <p className="text-xl text-gray-600">
            Discover our most popular and impactful messages
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayedTeachings.map((teaching) => (
            <Card key={teaching.id} className="group hover:shadow-xl transition-all duration-300 border-0 shadow-md">
              {/* Only show image if there's a thumbnail or YouTube URL */}
              {(teaching.thumbnail || teaching.youtubeUrl) && (
                <div className="relative overflow-hidden rounded-t-lg">
                  <ImageWithFallback
                    src={teaching.thumbnail || (teaching.youtubeUrl ? `https://img.youtube.com/vi/${extractVideoId(teaching.youtubeUrl)}/hqdefault.jpg` : '')}
                    alt={teaching.title}
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                <div className="absolute top-4 left-4">
                  <Badge className="bg-yellow-500 text-black">
                    Featured
                  </Badge>
                </div>
                <div className="absolute top-4 right-4 flex flex-wrap gap-1 max-w-20 justify-end">
                  {getFormatIcons(teaching.formats, teaching)}
                </div>
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => onViewTeaching?.(teaching.id)}
                      className="bg-white/90 text-gray-900 hover:bg-white"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View
                    </Button>
                  </div>
                </div>
              )}

              <CardHeader className="pb-3">
                <div className="flex items-center justify-between mb-2">
                  <Badge variant="outline" className="text-xs">
                    {teaching.category}
                  </Badge>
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

              <CardContent className="pb-4">
                <p className="text-gray-600 text-sm leading-relaxed line-clamp-3">
                  {teaching.description}
                </p>

                <div className="flex items-center justify-between mt-4 text-xs text-gray-500">
                  <div className="flex items-center">
                    <Eye className="w-3 h-3 mr-1" />
                    {teaching.views.toLocaleString()} views
                  </div>
                  <div className="flex items-center">
                    <Download className="w-3 h-3 mr-1" />
                    {teaching.downloads.toLocaleString()} downloads
                  </div>
                </div>
              </CardContent>

              <CardFooter className="pt-0">
                {/* Simplified Action Buttons */}
                <div className="flex gap-2 w-full">
                  {/* Play button - only show if there's a video */}
                  {teaching.youtubeUrl && teaching.formats?.hasVideo && (
                    <Button 
                      size="sm"
                      className="flex-1"
                      onClick={() => handlePlay(teaching)}
                    >
                      <Play className="w-4 h-4 mr-2" />
                      Play
                    </Button>
                  )}
                  
                  {/* View button - always show if onViewTeaching is available */}
                  {onViewTeaching && (
                    <Button 
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => onViewTeaching(teaching.id)}
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View
                    </Button>
                  )}
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>

        <div className="text-center mt-12">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {/* Show/Hide Featured Teachings Button */}
            {hasMoreTeachings && (
              <Button 
                size="lg" 
                variant="secondary" 
                className="px-8"
                onClick={() => setShowAll(!showAll)}
              >
                {showAll ? 'Show Less Featured' : `Show All Featured (${teachings.length})`}
              </Button>
            )}
            
            {/* View All Teachings Button */}
            <Button 
              size="lg" 
              variant="outline" 
              className="px-8"
              onClick={onNavigateToTeachings}
            >
              View All Teachings
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}