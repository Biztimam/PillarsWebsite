import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { 
  ArrowLeft, 
  Download, 
  Eye, 
  User, 
  Calendar, 
  Tag, 
  Play,
  FileText,
  Music,
  Youtube,
  ExternalLink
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
  tags: string[];
  createdAt: string;
}

interface TeachingDetailProps {
  teachingId: string;
  onBack: () => void;
}

export function TeachingDetail({ teachingId, onBack }: TeachingDetailProps) {
  const [teaching, setTeaching] = useState<Teaching | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    fetchTeaching();
    incrementView();
  }, [teachingId]);

  const fetchTeaching = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/teachings/${teachingId}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setTeaching(data);
      } else {
        toast.error('Teaching not found');
        onBack();
      }
    } catch (error) {
      console.error('Error fetching teaching:', error);
      toast.error('Failed to load teaching');
      onBack();
    } finally {
      setLoading(false);
    }
  };

  const incrementView = async () => {
    try {
      await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/teachings/${teachingId}/view`,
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

  const handleDownload = async (type: 'audio' | 'document', url: string, filename: string) => {
    setDownloading(type);
    try {
      // Track download
      await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/teachings/${teachingId}/download`,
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
      setTeaching(prev => prev ? { ...prev, downloads: prev.downloads + 1 } : null);
      
      toast.success(`${filename} download started`);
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

  if (!teaching) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Teaching Not Found</h2>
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
            Back to Teachings
          </Button>
          
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline">{teaching.category}</Badge>
            {teaching.formats.hasVideo && (
              <Badge className="bg-red-100 text-red-800">
                <Youtube className="w-3 h-3 mr-1" />
                Video
              </Badge>
            )}
            {teaching.formats.hasAudio && (
              <Badge className="bg-green-100 text-green-800">
                <Music className="w-3 h-3 mr-1" />
                Audio
              </Badge>
            )}
            {teaching.formats.hasPdf && (
              <Badge className="bg-blue-100 text-blue-800">
                <FileText className="w-3 h-3 mr-1" />
                PDF
              </Badge>
            )}
          </div>
          
          <h1 className="text-4xl font-bold text-gray-900 mb-4">{teaching.title}</h1>
          
          <div className="flex flex-wrap items-center gap-6 text-gray-600 mb-6">
            <div className="flex items-center gap-2">
              <User className="w-5 h-5" />
              <span>{teaching.speaker}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              <span>{formatDate(teaching.date)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Download className="w-5 h-5" />
              <span>{teaching.downloads} downloads</span>
            </div>
            <div className="flex items-center gap-2">
              <Eye className="w-5 h-5" />
              <span>{teaching.views} views</span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Video Player */}
            {teaching.youtubeUrl && extractVideoId(teaching.youtubeUrl) && (
              <Card>
                <CardContent className="p-0">
                  <div className="aspect-video">
                    <iframe
                      width="100%"
                      height="100%"
                      src={`https://www.youtube.com/embed/${extractVideoId(teaching.youtubeUrl)}`}
                      title={teaching.title}
                      className="rounded-lg"
                      allowFullScreen
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Thumbnail if no video */}
            {(!teaching.youtubeUrl || !extractVideoId(teaching.youtubeUrl)) && teaching.thumbnail && (
              <Card>
                <CardContent className="p-0">
                  <ImageWithFallback
                    src={teaching.thumbnail}
                    alt={teaching.title}
                    className="w-full h-64 object-cover rounded-lg"
                  />
                </CardContent>
              </Card>
            )}

            {/* Description */}
            <Card>
              <CardHeader>
                <CardTitle>About This Teaching</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {teaching.description}
                </p>
              </CardContent>
            </Card>

            {/* Tags */}
            {teaching.tags && teaching.tags.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Tag className="w-5 h-5" />
                    Tags
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {teaching.tags.map(tag => (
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
            <Card>
              <CardHeader>
                <CardTitle>Download Options</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {teaching.youtubeUrl && (
                  <Button
                    variant="outline"
                    className="w-full justify-between text-red-600 border-red-200 hover:bg-red-50"
                    onClick={() => window.open(teaching.youtubeUrl, '_blank')}
                  >
                    <div className="flex items-center gap-2">
                      <Youtube className="w-4 h-4" />
                      Watch on YouTube
                    </div>
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                )}

                {teaching.audioUrl && (
                  <Button
                    variant="outline"
                    className="w-full justify-between text-green-600 border-green-200 hover:bg-green-50"
                    onClick={() => handleDownload('audio', teaching.audioUrl!, 'Audio File')}
                    disabled={downloading === 'audio'}
                  >
                    <div className="flex items-center gap-2">
                      <Music className="w-4 h-4" />
                      {downloading === 'audio' ? 'Downloading...' : 'Download Audio'}
                    </div>
                    <Download className="w-4 h-4" />
                  </Button>
                )}

                {teaching.documentUrl && (
                  <Button
                    variant="outline"
                    className="w-full justify-between text-blue-600 border-blue-200 hover:bg-blue-50"
                    onClick={() => handleDownload('document', teaching.documentUrl!, 'Document')}
                    disabled={downloading === 'document'}
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      {downloading === 'document' ? 'Downloading...' : 'Download PDF'}
                    </div>
                    <Download className="w-4 h-4" />
                  </Button>
                )}

                {!teaching.audioUrl && !teaching.documentUrl && !teaching.youtubeUrl && (
                  <p className="text-gray-500 text-sm text-center py-4">
                    No downloads available for this teaching
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Teaching Info */}
            <Card>
              <CardHeader>
                <CardTitle>Teaching Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Speaker</dt>
                  <dd className="text-sm text-gray-900">{teaching.speaker}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Date</dt>
                  <dd className="text-sm text-gray-900">{formatDate(teaching.date)}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Category</dt>
                  <dd className="text-sm text-gray-900">{teaching.category}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Downloads</dt>
                  <dd className="text-sm text-gray-900">{teaching.downloads.toLocaleString()}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Views</dt>
                  <dd className="text-sm text-gray-900">{teaching.views.toLocaleString()}</dd>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}