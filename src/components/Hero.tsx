import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Play, Download, BookOpen, Youtube } from 'lucide-react';
import { ImageWithFallback } from './shared/ImageWithFallback';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import heroImage from '../assets/Hero-Image.png';

interface HeroProps {
  onNavigateToTeachings?: () => void;
  onViewTeaching?: (teachingId: string) => void;
}

interface HeroContent {
  featuredVideo?: {
    id: string;
    title: string;
    youtubeUrl: string;
    thumbnail?: string;
  };
  latestTeaching?: {
    id: string;
    title: string;
    speaker: string;
  };
  stats: {
    totalTeachings: number;
    totalDownloads: number;
    totalSubscribers: number;
  };
}

export function Hero({ onNavigateToTeachings, onViewTeaching }: HeroProps = {}) {
  const [heroContent, setHeroContent] = useState<HeroContent>({
    stats: {
      totalTeachings: 14,
      totalDownloads: 3000,
      totalSubscribers: 0
    }
  });
  const [showVideoModal, setShowVideoModal] = useState(false);

  useEffect(() => {
    fetchHeroContent();
  }, []);

  const fetchHeroContent = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/hero-content`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setHeroContent(data);
      } else {
        // Try to fetch stats separately
        const statsResponse = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/stats`,
          {
            headers: {
              'Authorization': `Bearer ${publicAnonKey}`,
              'Content-Type': 'application/json',
            },
          }
        );

        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          setHeroContent(prev => ({ ...prev, stats: statsData }));
        }
      }
    } catch (error) {
      console.error('Error fetching hero content:', error);
      // Keep default content
    }
  };

  const handleWatchLatest = () => {
    if (heroContent.latestTeaching && onViewTeaching) {
      onViewTeaching(heroContent.latestTeaching.id);
    } else {
      // Fallback to featured video
      if (heroContent.featuredVideo?.youtubeUrl) {
        setShowVideoModal(true);
      } else {
        onNavigateToTeachings?.();
      }
    }
  };

  const handleWatchIntro = () => {
    if (heroContent.featuredVideo?.youtubeUrl) {
      setShowVideoModal(true);
    } else {
      // Fallback behavior
      onNavigateToTeachings?.();
    }
  };

  const extractVideoId = (url: string): string | null => {
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  };

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(0) + 'K+';
    }
    return num.toString() + '+';
  };

  return (
    <>
      <section className="relative bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 text-white overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-black/20">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGcgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIj4KPGcgZmlsbD0iIzAwMCIgZmlsbC1vcGFjaXR5PSIwLjA1Ij4KPGNpcmNsZSBjeD0iMjkuNSIgY3k9IjI5LjUiIHI9IjI5LjUiLz4KPC9nPgo8L2c+Cjwvc3ZnPg==')] opacity-30"></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 md:py-24 lg:py-32">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 items-center">
            {/* Content */}
            <div className="space-y-6 md:space-y-8 text-center lg:text-left">
              <div className="space-y-4">
                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
                  Building Lives on 
                  <span className="text-yellow-400"> Solid Foundations</span>
                </h1>
                <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-blue-100 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                  Discover transformative biblical teachings that strengthen your faith and guide your spiritual journey.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center lg:justify-start">
                <Button 
                  size="lg" 
                  className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold px-6 sm:px-8 py-3 text-base sm:text-lg w-full sm:w-auto touch-target"
                  onClick={handleWatchLatest}
                >
                  <Play className="mr-2 w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="hidden sm:inline">Watch Latest Teaching</span>
                  <span className="sm:hidden">Watch Latest</span>
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-2 border-white text-white bg-transparent hover:bg-white hover:text-blue-900 px-6 sm:px-8 py-3 text-base sm:text-lg font-semibold w-full sm:w-auto touch-target"
                  onClick={onNavigateToTeachings}
                >
                  <BookOpen className="mr-2 w-4 h-4 sm:w-5 sm:h-5" />
                  Browse Teachings
                </Button>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 sm:gap-8 pt-6 sm:pt-8 border-t border-blue-600">
                <div className="text-center lg:text-left">
                  <div className="text-2xl sm:text-3xl font-bold text-yellow-400">{formatNumber(heroContent.stats.totalTeachings)}</div>
                  <div className="text-sm sm:text-base text-blue-200">Teachings</div>
                </div>
                <div className="text-center lg:text-left">
                  <div className="text-2xl sm:text-3xl font-bold text-yellow-400">{formatNumber(heroContent.stats.totalDownloads)}</div>
                  <div className="text-sm sm:text-base text-blue-200">Downloads</div>
                </div>
                <div className="text-center lg:text-left">
                  <div className="text-2xl sm:text-3xl font-bold text-yellow-400">{formatNumber(heroContent.stats.totalSubscribers)}</div>
                  <div className="text-sm sm:text-base text-blue-200">Subscribers</div>
                </div>
              </div>
            </div>

            {/* Featured Image/Video */}
            <div className="relative mt-8 lg:mt-0">
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <ImageWithFallback
                  src={heroContent.featuredVideo?.thumbnail || heroImage}
                  alt="Building Lives on Solid Foundations"
                  className="w-full h-64 sm:h-80 md:h-96 object-cover"
                />
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                  <Button 
                    size="lg" 
                    className="bg-white/20 hover:bg-white/30 text-white border-2 border-white backdrop-blur-sm font-semibold touch-target"
                    onClick={handleWatchIntro}
                  >
                    <Play className="mr-2 w-5 h-5 sm:w-6 sm:h-6" />
                    Watch Intro
                  </Button>
                </div>
                
                {/* YouTube indicator */}
                {heroContent.featuredVideo?.youtubeUrl && (
                  <div className="absolute top-2 right-2 sm:top-4 sm:right-4">
                    <div className="bg-red-600 text-white px-2 py-1 sm:px-3 rounded-full flex items-center gap-1 text-xs sm:text-sm">
                      <Youtube className="w-3 h-3 sm:w-4 sm:h-4" />
                      Video
                    </div>
                  </div>
                )}
              </div>

              {/* Floating Card - Hidden on mobile, visible on larger screens */}
              <div className="hidden lg:block absolute -bottom-6 -left-6 bg-white rounded-xl p-4 xl:p-6 shadow-2xl text-gray-900 max-w-xs xl:max-w-sm">
                <div className="flex items-center space-x-3 xl:space-x-4">
                  <div className="w-10 h-10 xl:w-12 xl:h-12 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <Download className="w-5 h-5 xl:w-6 xl:h-6 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm xl:text-base">Latest Teaching</div>
                    <div className="text-xs xl:text-sm text-gray-600 truncate">
                      {heroContent.latestTeaching?.title || 'No teachings yet'}
                    </div>
                    <div className="text-xs text-blue-600 font-medium">Available Now</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Video Modal */}
      {showVideoModal && heroContent.featuredVideo?.youtubeUrl && (
        <div 
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={() => setShowVideoModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="video-modal-title"
        >
          <div 
            className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-3 sm:p-4 border-b">
              <h3 id="video-modal-title" className="text-base sm:text-lg font-semibold truncate pr-4">
                {heroContent.featuredVideo.title || 'Featured Video'}
              </h3>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setShowVideoModal(false)}
                className="flex-shrink-0"
                aria-label="Close video modal"
              >
                ✕
              </Button>
            </div>
            <div className="aspect-video">
              <iframe
                width="100%"
                height="100%"
                src={`https://www.youtube.com/embed/${extractVideoId(heroContent.featuredVideo.youtubeUrl)}`}
                title={heroContent.featuredVideo.title || 'Featured Video'}
                allowFullScreen
                className="border-0"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}