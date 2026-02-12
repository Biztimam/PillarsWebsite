import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { 
  Search, 
  Edit, 
  Trash2, 
  Download,
  Eye,
  Video,
  Music,
  FileText,
  Calendar,
  User,
  ExternalLink,
  Youtube,
  AlertTriangle,
  Sparkles
} from 'lucide-react';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { useAdminAuth } from '../../utils/adminAuth';
import { toast } from 'sonner@2.0.3';
import { ConfirmationModal } from '../ui/confirmation-modal';
import { CustomPagination } from '../ui/custom-pagination';

interface Teaching {
  id: string;
  title: string;
  description: string;
  speaker: string;
  date: string;
  category: string;
  theme?: string;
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

interface TeachingsListProps {
  onClose: () => void;
  onEdit?: (teaching: Teaching) => void;
}

export function TeachingsList({ onClose, onEdit }: TeachingsListProps) {
  const { getAccessToken, hasRole, admin } = useAdminAuth();
  
  const [teachings, setTeachings] = useState<Teaching[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const [cleaningUp, setCleaningUp] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Confirmation Modal State
  const [confirmation, setConfirmation] = useState<{
    isOpen: boolean;
    type: 'delete' | 'cleanup' | null;
    title: string;
    message: string;
    item?: Teaching;
  }>({
    isOpen: false,
    type: null,
    title: '',
    message: '',
  });

  // Check if user is moderator (view-only)
  const isModerator = admin?.role === 'moderator';
  const isSuperAdmin = admin?.role === 'super_admin';

  useEffect(() => {
    fetchTeachings();
  }, []);

  const fetchTeachings = async () => {
    try {
      setLoading(true);
      const accessToken = await getAccessToken();
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/teachings`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken || publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setTeachings(data);
      } else {
        toast.error('Failed to fetch teachings');
      }
    } catch (error) {
      console.error('Error fetching teachings:', error);
      toast.error('Failed to fetch teachings');
    } finally {
      setLoading(false);
    }
  };

  const initiateDelete = (teaching: Teaching) => {
    setConfirmation({
      isOpen: true,
      type: 'delete',
      title: 'Delete Teaching',
      message: `Are you sure you want to delete "${teaching.title}"? This action cannot be undone.`,
      item: teaching
    });
  };

  const performDelete = async (teaching: Teaching) => {
    setDeleting(teaching.id);
    setProcessing(true);
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        toast.error('Authentication required');
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/teachings/${teaching.id}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        setTeachings(prev => prev.filter(t => t.id !== teaching.id));
        toast.success('Teaching deleted successfully');
      } else {
        toast.error('Failed to delete teaching');
      }
    } catch (error) {
      console.error('Error deleting teaching:', error);
      toast.error('Failed to delete teaching');
    } finally {
      setDeleting(null);
      setProcessing(false);
      setConfirmation({ isOpen: false, type: null, title: '', message: '' });
    }
  };

  const initiateCleanup = () => {
    setConfirmation({
      isOpen: true,
      type: 'cleanup',
      title: 'Cleanup Invalid Data',
      message: 'This will remove all teachings with missing or invalid data. Continue?',
    });
  };

  const performCleanup = async () => {
    setCleaningUp(true);
    setProcessing(true);
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        toast.error('Authentication required');
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/teachings/cleanup-invalid`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const result = await response.json();
        toast.success(`Cleaned up ${result.deletedCount || 0} invalid teaching(s)`);
        // Refresh the list
        await fetchTeachings();
      } else {
        const error = await response.text();
        console.error('Cleanup error:', error);
        toast.error('Failed to cleanup invalid teachings');
      }
    } catch (error) {
      console.error('Error cleaning up invalid teachings:', error);
      toast.error('Failed to cleanup invalid teachings');
    } finally {
      setCleaningUp(false);
      setProcessing(false);
      setConfirmation({ isOpen: false, type: null, title: '', message: '' });
    }
  };

  const handleConfirmAction = async () => {
    if (confirmation.type === 'delete' && confirmation.item) {
      await performDelete(confirmation.item);
    } else if (confirmation.type === 'cleanup') {
      await performCleanup();
    }
  };

  const getFormatIcons = (formats: Teaching['formats'], teaching: Teaching) => {
    const icons = [];
    
    // Safety check for formats
    const safeFormats = formats || { hasVideo: false, hasAudio: false, hasPdf: false };
    
    if (safeFormats.hasVideo && teaching.youtubeUrl) {
      icons.push(
        <div key={`${teaching.id}-icon-video`} className="flex items-center gap-1 text-red-600">
          <Youtube className="w-4 h-4" />
          <span className="text-xs">Video</span>
        </div>
      );
    }
    
    if (safeFormats.hasAudio && teaching.audioUrl) {
      icons.push(
        <div key={`${teaching.id}-icon-audio`} className="flex items-center gap-1 text-green-600">
          <Music className="w-4 h-4" />
          <span className="text-xs">Audio</span>
        </div>
      );
    }
    
    if (safeFormats.hasPdf && teaching.documentUrl) {
      icons.push(
        <div key={`${teaching.id}-icon-pdf`} className="flex items-center gap-1 text-blue-600">
          <FileText className="w-4 h-4" />
          <span className="text-xs">PDF</span>
        </div>
      );
    }
    
    return <>{icons}</>;
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Invalid Date';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid Date';
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const filteredTeachings = teachings.filter(teaching =>
    (teaching.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (teaching.speaker || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (teaching.category || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (teaching.description || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination calculations
  const totalPages = Math.ceil(filteredTeachings.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedTeachings = filteredTeachings.slice(startIndex, endIndex);

  // Reset to page 1 on search
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Card key="loading-card">
          <CardHeader>
            <CardTitle>Loading Teachings...</CardTitle>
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
      <Card key="main-card">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>All Teachings ({filteredTeachings.length})</span>
            <div className="flex gap-2">
              {isSuperAdmin && (
                <Button 
                  variant="outline" 
                  onClick={initiateCleanup}
                  disabled={cleaningUp}
                  className="border-orange-300 text-orange-700 hover:bg-orange-50"
                >
                  {cleaningUp ? (
                    <>
                      <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                      Cleaning...
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4 mr-2" />
                      Cleanup Invalid
                    </>
                  )}
                </Button>
              )}
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Info Banner for Invalid Teachings */}
          {isSuperAdmin && teachings.some(t => !t.title || !t.description || !t.speaker || !t.theme || !t.category) && (
            <div className="mb-4 p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-orange-900">Invalid teachings detected</p>
                  <p className="text-xs text-orange-700 mt-1">
                    Some teachings have missing or invalid data. Use the "Cleanup Invalid" button to remove them automatically.
                  </p>
                </div>
              </div>
            </div>
          )}
          
          {/* Search */}
          <div className="mb-6">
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

          {/* Teachings List */}
          {filteredTeachings.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {searchQuery ? 'No teachings found' : 'No teachings yet'}
              </h3>
              <p className="text-gray-600">
                {searchQuery ? 'Try adjusting your search query' : 'Start by adding your first teaching'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {paginatedTeachings.map((teaching, index) => {
                // Check if teaching is invalid
                const isInvalid = !teaching.title || !teaching.description || !teaching.speaker || 
                                 !teaching.theme || !teaching.category || 
                                 formatDate(teaching.date) === 'Invalid Date';
                
                return (
                  <Card key={`${teaching.id}-${index}`} className={`border hover:shadow-md transition-shadow ${isInvalid ? 'border-orange-300 bg-orange-50/30' : ''}`}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          {/* Invalid Warning Badge */}
                          {isInvalid && (
                            <div className="mb-3">
                              <Badge variant="destructive" className="bg-orange-600">
                                <AlertTriangle className="w-3 h-3 mr-1" />
                                Invalid Data - Should be Deleted
                              </Badge>
                            </div>
                          )}
                          
                          {/* Title and Description */}
                          <div className="mb-3">
                            <h3 className="text-lg font-semibold text-gray-900 mb-1">
                              {teaching.title || '[No Title]'}
                            </h3>
                            <p className="text-sm text-gray-600 line-clamp-2">
                              {teaching.description || '[No Description]'}
                            </p>
                          </div>

                        {/* Metadata */}
                        <div className="flex flex-wrap items-center gap-4 mb-3 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <User className="w-4 h-4" />
                            {teaching.speaker || '[No Speaker]'}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {formatDate(teaching.date)}
                          </span>
                          <Badge variant="outline" className="text-xs">
                            {teaching.category || '[No Category]'}
                          </Badge>
                          {teaching.theme && (
                            <Badge variant="outline" className="text-xs">
                              {teaching.theme}
                            </Badge>
                          )}
                        </div>

                        {/* Format Icons */}
                        <div className="flex flex-wrap items-center gap-3 mb-3">
                          {getFormatIcons(teaching.formats, teaching)}
                        </div>

                        {/* Stats */}
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Download className="w-3 h-3" />
                            {teaching.downloads} downloads
                          </span>
                          <span className="flex items-center gap-1">
                            <Eye className="w-3 h-3" />
                            {teaching.views} views
                          </span>
                          <span>Created {formatDate(teaching.createdAt || teaching.date)}</span>
                        </div>

                        {/* Tags */}
                        {teaching.tags && teaching.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {teaching.tags.map((tag, index) => (
                              <Badge key={`${teaching.id}-tag-${index}-${tag}`} variant="secondary" className="text-xs">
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
                          {teaching.youtubeUrl ? (
                            <Button
                              key="view-video"
                              variant="ghost"
                              size="sm"
                              onClick={() => window.open(teaching.youtubeUrl, '_blank')}
                              className="justify-start p-1 h-auto text-red-600"
                            >
                              <Youtube className="w-4 h-4 mr-1" />
                              Video
                            </Button>
                          ) : null}
                          {teaching.audioUrl ? (
                            <Button
                              key="view-audio"
                              variant="ghost"
                              size="sm"
                              onClick={() => window.open(teaching.audioUrl, '_blank')}
                              className="justify-start p-1 h-auto text-green-600"
                            >
                              <Music className="w-4 h-4 mr-1" />
                              Audio
                            </Button>
                          ) : null}
                          {teaching.documentUrl ? (
                            <Button
                              key="view-pdf"
                              variant="ghost"
                              size="sm"
                              onClick={() => window.open(teaching.documentUrl, '_blank')}
                              className="justify-start p-1 h-auto text-blue-600"
                            >
                              <FileText className="w-4 h-4 mr-1" />
                              PDF
                            </Button>
                          ) : null}
                        </div>

                        {/* Edit/Delete Actions */}
                        <div className="flex gap-2 mt-2">
                          {onEdit && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onEdit(teaching)}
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
                              onClick={() => initiateDelete(teaching)}
                              disabled={deleting === teaching.id}
                              className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              {deleting === teaching.id ? 'Deleting...' : 'Delete'}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                );
              })}

              <CustomPagination
                currentPage={currentPage}
                totalItems={filteredTeachings.length}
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
        isOpen={confirmation.isOpen}
        onClose={() => setConfirmation({ ...confirmation, isOpen: false })}
        onConfirm={handleConfirmAction}
        title={confirmation.title}
        message={confirmation.message}
        confirmLabel={confirmation.type === 'delete' ? 'Delete' : 'Confirm'}
        variant="destructive"
        isLoading={processing}
        processingText={confirmation.type === 'delete' ? 'Deleting...' : 'Cleaning up...'}
      />
    </div>
  );
}
