import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Switch } from '../ui/switch';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { 
  Upload, 
  Video, 
  FileText, 
  Image, 
  Music, 
  Link, 
  X, 
  CheckCircle,
  AlertCircle,
  FileIcon,
  Youtube,
  Download,
  Settings,
  Eye,
  Tag
} from 'lucide-react';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { useAdminAuth } from '../../utils/adminAuth';
import { toast } from 'sonner@2.0.3';
import { CategoryManager } from './CategoryManager';
import { ThemeManager } from './ThemeManager';

interface FileUpload {
  id: string;
  name: string;
  type: string;
  size: number;
  url?: string;
  status: 'uploading' | 'completed' | 'error';
  progress: number;
  formatType: 'pdf' | 'audio' | 'thumbnail';
}

interface TeachingData {
  title: string;
  description: string;
  speaker: string;
  theme: string;
  category: string;
  featured: boolean;
  thumbnail: string;
  youtubeUrl: string;
  audioUrl: string;
  documentUrl: string;
  tags: string[];
  fileUploads: FileUpload[];
  formats: {
    hasVideo: boolean;
    hasAudio: boolean;
    hasPdf: boolean;
  };
}

interface AddTeachingProps {
  onSuccess: () => void;
  onCancel: () => void;
  editingTeaching?: any;
}

export function AddTeaching({ onSuccess, onCancel, editingTeaching }: AddTeachingProps) {
  const { getAccessToken, admin } = useAdminAuth();
  
  const [formData, setFormData] = useState<TeachingData>({
    title: editingTeaching?.title || '',
    description: editingTeaching?.description || '',
    speaker: editingTeaching?.speaker || '',
    theme: editingTeaching?.theme || '',
    category: editingTeaching?.category || '',
    featured: editingTeaching?.featured || false,
    thumbnail: editingTeaching?.thumbnail || '',
    youtubeUrl: editingTeaching?.youtubeUrl || '',
    audioUrl: editingTeaching?.audioUrl || '',
    documentUrl: editingTeaching?.documentUrl || '',
    tags: editingTeaching?.tags || [],
    fileUploads: [],
    formats: editingTeaching?.formats || {
      hasVideo: false,
      hasAudio: false,
      hasPdf: false
    }
  });

  // Check if user is moderator (view-only)
  const isModerator = admin?.role === 'moderator';

  const [themes, setThemes] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [previewMode, setPreviewMode] = useState(isModerator); // Start in preview mode for moderators
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [showThemeManager, setShowThemeManager] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingThemes, setLoadingThemes] = useState(true);

  // Load themes and categories on component mount
  useEffect(() => {
    fetchThemes();
    fetchCategories();
  }, []);

  const fetchThemes = async () => {
    try {
      setLoadingThemes(true);
      const accessToken = await getAccessToken();
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/themes/teachings`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken || publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Fetched themes from server:', data);
        setThemes(data);
        console.log('📋 Themes state set to:', data);
      } else {
        console.warn('⚠️ Failed to fetch themes, using fallback');
        // Fallback themes
        setThemes(['Marriage', 'Wisdom', 'Foundation']);
      }
    } catch (error) {
      console.error('Error fetching themes:', error);
      setThemes(['Marriage', 'Wisdom', 'Foundation']);
    } finally {
      setLoadingThemes(false);
    }
  };

  const fetchCategories = async () => {
    try {
      setLoadingCategories(true);
      const accessToken = await getAccessToken();
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/categories/teachings`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken || publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log('Fetched categories from server:', data);
        setCategories(data);
      } else {
        console.warn('Failed to fetch categories, using fallback');
        // Fallback categories
        setCategories(['Faith Series', 'Prayer', 'Purpose', 'Worship']);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      setCategories(['Faith Series', 'Prayer', 'Purpose', 'Worship']);
    } finally {
      setLoadingCategories(false);
    }
  };

  const handleThemesUpdate = (newThemes: string[]) => {
    console.log('📥 AddTeaching received theme update:', newThemes);
    setThemes(newThemes);
    console.log('📋 Local themes state updated to:', newThemes);
    // Don't close the manager - let user close it manually
    // Refresh themes from server to ensure dropdown is updated
    setTimeout(() => {
      console.log('🔄 Refreshing themes from server after 100ms delay...');
      fetchThemes();
    }, 100);
  };

  const handleCategoriesUpdate = (newCategories: string[]) => {
    console.log('AddTeaching received category update:', newCategories);
    setCategories(newCategories);
    // Don't close the manager - let user close it manually
    // Refresh categories from server to ensure dropdown is updated
    setTimeout(() => {
      console.log('Refreshing categories from server...');
      fetchCategories();
    }, 100);
  };

  const fileTypes = {
    audio: { icon: Music, accept: 'audio/*', label: 'Audio File' },
    pdf: { icon: FileText, accept: '.pdf', label: 'PDF Document' },
    thumbnail: { icon: Image, accept: 'image/*', label: 'Thumbnail Image' }
  };

  const handleInputChange = (field: keyof TeachingData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const extractVideoId = (url: string): string | null => {
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  };

  const handleYouTubeUrlChange = (url: string) => {
    handleInputChange('youtubeUrl', url);
    
    if (url.trim()) {
      const videoId = extractVideoId(url);
      if (videoId) {
        setFormData(prev => ({
          ...prev,
          formats: { ...prev.formats, hasVideo: true }
        }));
      } else {
        toast.error('Please enter a valid YouTube URL');
        setFormData(prev => ({
          ...prev,
          formats: { ...prev.formats, hasVideo: false }
        }));
      }
    } else {
      setFormData(prev => ({
        ...prev,
        formats: { ...prev.formats, hasVideo: false }
      }));
    }
  };

  const handleFileUpload = async (file: File, fileType: 'audio' | 'pdf' | 'thumbnail') => {
    // Enforce 50MB file size limit (Supabase free plan limit)
    const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB in bytes
    if (file.size > MAX_FILE_SIZE) {
      toast.error('File exceeds 50MB limit.', { duration: 4000 });
      return;
    }

    const fileId = Date.now().toString();
    const newUpload: FileUpload = {
      id: fileId,
      name: file.name,
      type: file.type,
      size: file.size,
      status: 'uploading',
      progress: 0,
      formatType: fileType
    };

    setFormData(prev => ({
      ...prev,
      fileUploads: [...prev.fileUploads, newUpload]
    }));

    try {
      // Get admin access token
      const accessToken = await getAccessToken();
      if (!accessToken) {
        throw new Error('Admin authentication required');
      }

      // Step 1: Request upload URL
      const uploadUrlResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/upload-url`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            fileName: file.name,
            fileType: file.type,
            fileSize: file.size,
            type: `teaching-${fileType}`,
            teachingId: editingTeaching?.id || null,
            referenceTitle: editingTeaching?.title || formData.title || 'New Teaching'
          })
        }
      );

      if (!uploadUrlResponse.ok) {
        const errorData = await uploadUrlResponse.json();
        throw new Error(errorData.error || 'Failed to get upload URL');
      }

      const uploadUrlData = await uploadUrlResponse.json();
      
      // Step 2: Upload directly to Supabase Storage (no custom headers needed)
      const uploadResponse = await fetch(uploadUrlData.uploadUrl, {
        method: 'PUT',
        body: file
      });

      if (!uploadResponse.ok) {
        const errorText = await uploadResponse.text();
        console.error('Upload response error:', uploadResponse.status, errorText);
        throw new Error(`Upload failed with status ${uploadResponse.status}`);
      }

      // Update progress to 100% after successful upload
      setFormData(prev => ({
        ...prev,
        fileUploads: prev.fileUploads.map(upload =>
          upload.id === fileId
            ? { ...upload, progress: 100 }
            : upload
        )
      }));

      // Step 3: Confirm upload and get metadata
      const confirmResponse = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/upload-confirm`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            fileId: uploadUrlData.fileId,
            bucketName: uploadUrlData.bucketName,
            path: uploadUrlData.path
          })
        }
      );

      if (confirmResponse.ok) {
        const result = await confirmResponse.json();
        
        setFormData(prev => ({
          ...prev,
          fileUploads: prev.fileUploads.map(upload =>
            upload.id === fileId
              ? { ...upload, status: 'completed', progress: 100, url: result.url }
              : upload
          ),
          formats: {
            ...prev.formats,
            hasAudio: fileType === 'audio' ? true : prev.formats.hasAudio,
            hasPdf: fileType === 'pdf' ? true : prev.formats.hasPdf
          }
        }));

        // Update the appropriate URL field
        if (fileType === 'audio') {
          handleInputChange('audioUrl', result.url);
        } else if (fileType === 'pdf') {
          handleInputChange('documentUrl', result.url);
        } else if (fileType === 'thumbnail') {
          handleInputChange('thumbnail', result.url);
        }

        toast.success(`${file.name} uploaded successfully!`);
      } else {
        const errorData = await confirmResponse.json();
        throw new Error(errorData.error || 'Upload failed');
      }
    } catch (error) {
      setFormData(prev => ({
        ...prev,
        fileUploads: prev.fileUploads.map(upload =>
          upload.id === fileId
            ? { ...upload, status: 'error', progress: 0 }
            : upload
        )
      }));
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('Upload error details:', error);
      
      // Provide helpful error messages
      if (errorMessage.includes('Failed to fetch')) {
        toast.error('Network error: Unable to connect to the server. Please check your internet connection and try again.', { duration: 6000 });
      } else if (errorMessage.includes('editor role required') || errorMessage.includes('Forbidden')) {
        toast.error('You need Editor or Super Admin role to upload files. Please contact your administrator.');
      } else if (errorMessage.includes('Unauthorized') || errorMessage.includes('Admin access required')) {
        toast.error('Your session may have expired. Please log out and log back in.');
      } else {
        toast.error(`Failed to upload ${file.name}: ${errorMessage}`);
      }
    }
  };

  const handleDrop = (e: React.DragEvent, fileType: 'audio' | 'pdf' | 'thumbnail') => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    files.forEach(file => handleFileUpload(file, fileType));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, fileType: 'audio' | 'pdf' | 'thumbnail') => {
    const files = Array.from(e.target.files || []);
    files.forEach(file => handleFileUpload(file, fileType));
  };

  const removeFileUpload = (fileId: string) => {
    const upload = formData.fileUploads.find(u => u.id === fileId);
    if (upload) {
      setFormData(prev => ({
        ...prev,
        fileUploads: prev.fileUploads.filter(upload => upload.id !== fileId),
        formats: {
          ...prev.formats,
          hasAudio: upload.formatType === 'audio' ? false : prev.formats.hasAudio,
          hasPdf: upload.formatType === 'pdf' ? false : prev.formats.hasPdf
        }
      }));

      // Clear corresponding URL
      if (upload.formatType === 'audio') {
        handleInputChange('audioUrl', '');
      } else if (upload.formatType === 'pdf') {
        handleInputChange('documentUrl', '');
      } else if (upload.formatType === 'thumbnail') {
        handleInputChange('thumbnail', '');
      }
    }
  };

  // Function to remove existing files (for edit mode)
  const removeExistingFile = (fileType: 'audio' | 'pdf' | 'thumbnail') => {
    setFormData(prev => {
      const newFormData = { ...prev };
      
      if (fileType === 'audio') {
        newFormData.audioUrl = '';
        newFormData.formats.hasAudio = false;
      } else if (fileType === 'pdf') {
        newFormData.documentUrl = '';
        newFormData.formats.hasPdf = false;
      } else if (fileType === 'thumbnail') {
        newFormData.thumbnail = '';
      }
      
      return newFormData;
    });
    
    toast.success(`${fileType.charAt(0).toUpperCase() + fileType.slice(1)} file removed`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Comprehensive validation
    if (!formData.title || !formData.title.trim()) {
      toast.error('Please enter a teaching title');
      return;
    }
    
    if (!formData.description || !formData.description.trim()) {
      toast.error('Please enter a teaching description');
      return;
    }
    
    if (!formData.speaker || !formData.speaker.trim()) {
      toast.error('Please enter the speaker name');
      return;
    }
    
    if (!formData.theme || !formData.theme.trim()) {
      toast.error('Please select a theme');
      return;
    }
    
    if (!formData.category || !formData.category.trim()) {
      toast.error('Please select a category');
      return;
    }

    // Prevent accidental submission of incomplete data
    if (formData.title.trim().length < 3) {
      toast.error('Teaching title must be at least 3 characters');
      return;
    }

    if (formData.description.trim().length < 10) {
      toast.error('Teaching description must be at least 10 characters');
      return;
    }

    // Files are now optional - removed the requirement for at least one format

    setLoading(true);

    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        toast.error('Authentication required');
        return;
      }

      const teachingData = {
        title: formData.title,
        description: formData.description,
        speaker: formData.speaker,
        theme: formData.theme,
        category: formData.category,
        featured: formData.featured,
        thumbnail: formData.thumbnail,
        youtubeUrl: formData.youtubeUrl,
        audioUrl: formData.audioUrl,
        documentUrl: formData.documentUrl,
        tags: formData.tags,
        formats: formData.formats,
        date: editingTeaching?.date || new Date().toISOString().split('T')[0]
      };

      const url = editingTeaching 
        ? `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/teachings/${editingTeaching.id}`
        : `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/teachings`;

      const response = await fetch(url, {
        method: editingTeaching ? 'PUT' : 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(teachingData)
      });

      if (response.ok) {
        toast.success(editingTeaching ? 'Teaching updated successfully!' : 'Teaching added successfully!');
        onSuccess();
      } else {
        throw new Error(editingTeaching ? 'Failed to update teaching' : 'Failed to save teaching');
      }
    } catch (error) {
      toast.error(editingTeaching ? 'Failed to update teaching' : 'Failed to add teaching');
      console.error('Submit error:', error);
    } finally {
      setLoading(false);
    }
  };

  const FileUploadZone = ({ fileType, label }: { fileType: 'audio' | 'pdf' | 'thumbnail'; label: string }) => {
    const config = fileTypes[fileType];
    const Icon = config.icon;
    const hasFile = formData.fileUploads.some(f => f.formatType === fileType && f.status === 'completed');
    
    // Check for existing files in edit mode
    const existingFileUrl = fileType === 'audio' ? formData.audioUrl : 
                           fileType === 'pdf' ? formData.documentUrl : 
                           fileType === 'thumbnail' ? formData.thumbnail : null;
    
    const hasExistingFile = existingFileUrl && !hasFile;

    return (
      <div className="space-y-4">
        <Label className="text-sm font-medium flex items-center gap-2">
          {label} <span className="text-gray-400 text-xs">(Optional)</span>
          {(hasFile || hasExistingFile) && <CheckCircle className="w-4 h-4 text-green-500" />}
        </Label>
        
        {/* Show existing file if in edit mode */}
        {hasExistingFile && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Icon className="w-6 h-6 text-blue-600" />
                <div>
                  <p className="text-sm font-medium text-blue-900">
                    Current {config.label}
                  </p>
                  <p className="text-xs text-blue-700">
                    {fileType === 'thumbnail' ? 'Image uploaded' : `${config.label} available`}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(existingFileUrl, '_blank')}
                  className="text-blue-600 border-blue-300"
                >
                  View
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => removeExistingFile(fileType)}
                  className="text-red-600 border-red-300"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
        
        {/* Upload area */}
        {!hasExistingFile && (
          <div
            className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
              hasFile ? 'border-green-300 bg-green-50' : 'border-gray-300 hover:border-gray-400'
            }`}
            onDrop={(e) => handleDrop(e, fileType)}
            onDragOver={(e) => e.preventDefault()}
          >
            <Icon className={`w-8 h-8 mx-auto mb-2 ${hasFile ? 'text-green-500' : 'text-gray-400'}`} />
            <p className="text-sm text-gray-600 mb-2">
              Drag & drop your {config.label.toLowerCase()} here, or click to browse
            </p>
            <p className="text-xs text-gray-500 mb-3">Optional - you can skip this if not needed</p>
            <input
              type="file"
              accept={config.accept}
              onChange={(e) => handleFileSelect(e, fileType)}
              className="hidden"
              id={`file-${fileType}`}
            />
            <label htmlFor={`file-${fileType}`}>
              <Button type="button" variant="outline" size="sm" asChild>
                <span>
                  <Upload className="w-4 h-4 mr-2" />
                  Choose File
                </span>
              </Button>
            </label>
          </div>
        )}
        
        {/* Replace existing file option */}
        {hasExistingFile && (
          <div className="text-center">
            <input
              type="file"
              accept={config.accept}
              onChange={(e) => handleFileSelect(e, fileType)}
              className="hidden"
              id={`file-replace-${fileType}`}
            />
            <label htmlFor={`file-replace-${fileType}`}>
              <Button type="button" variant="outline" size="sm" asChild>
                <span>
                  <Upload className="w-4 h-4 mr-2" />
                  Replace {config.label}
                </span>
              </Button>
            </label>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>{editingTeaching ? 'Edit Teaching' : 'Add New Teaching'}</span>
            <div className="flex items-center gap-2">
              <Button 
                type="button" 
                variant="outline" 
                size="sm"
                onClick={() => setPreviewMode(!previewMode)}
              >
                <Eye className="w-4 h-4 mr-2" />
                {previewMode ? 'Edit' : 'Preview'}
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                size="sm"
                onClick={() => setShowThemeManager(!showThemeManager)}
              >
                <Settings className="w-4 h-4 mr-2" />
                Manage Themes
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                size="sm"
                onClick={() => setShowCategoryManager(!showCategoryManager)}
              >
                <Settings className="w-4 h-4 mr-2" />
                Manage Categories
              </Button>
              <Button variant="outline" onClick={onCancel}>
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className={`grid gap-6 ${showThemeManager || showCategoryManager ? 'lg:grid-cols-3' : 'lg:grid-cols-1'}`}>
            <div className={showThemeManager || showCategoryManager ? 'lg:col-span-2' : ''}>
              {previewMode ? (
                // Preview Mode
                <div className="space-y-6">
                  {/* Header Section */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{formData.category || 'Category'}</Badge>
                      <Badge variant="outline">{formData.theme || 'Theme'}</Badge>
                      {formData.formats.hasVideo && (
                        <Badge className="bg-red-100 text-red-800">
                          <Youtube className="w-3 h-3 mr-1" />
                          Video
                        </Badge>
                      )}
                      {formData.formats.hasAudio && (
                        <Badge className="bg-green-100 text-green-800">
                          <Music className="w-3 h-3 mr-1" />
                          Audio
                        </Badge>
                      )}
                      {formData.formats.hasPdf && (
                        <Badge className="bg-blue-100 text-blue-800">
                          <FileText className="w-3 h-3 mr-1" />
                          PDF
                        </Badge>
                      )}
                      {formData.featured && (
                        <Badge className="bg-yellow-100 text-yellow-800">
                          Featured
                        </Badge>
                      )}
                    </div>

                    <h1 className="text-3xl font-bold text-gray-900">
                      {formData.title || 'Teaching Title'}
                    </h1>

                    <div className="flex items-center gap-2 text-gray-600">
                      <span>By {formData.speaker || 'Speaker Name'}</span>
                    </div>
                  </div>

                  {/* Video Player */}
                  {formData.youtubeUrl && extractVideoId(formData.youtubeUrl) && (
                    <Card>
                      <CardContent className="p-0">
                        <div className="aspect-video">
                          <iframe
                            width="100%"
                            height="100%"
                            src={`https://www.youtube.com/embed/${extractVideoId(formData.youtubeUrl)}`}
                            title={formData.title}
                            className="rounded-lg"
                            allowFullScreen
                          />
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Thumbnail if no video */}
                  {(!formData.youtubeUrl || !extractVideoId(formData.youtubeUrl)) && formData.thumbnail && (
                    <Card>
                      <CardContent className="p-0">
                        <img
                          src={formData.thumbnail}
                          alt={formData.title}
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
                        {formData.description || 'Teaching description will appear here...'}
                      </p>
                    </CardContent>
                  </Card>

                  {/* Download Options */}
                  {(formData.audioUrl || formData.documentUrl) && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Download Options</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {formData.audioUrl && (
                            <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                <Music className="w-6 h-6 text-green-600" />
                                <div>
                                  <p className="font-medium text-gray-900">Audio Version</p>
                                  <p className="text-sm text-gray-600">Download and listen offline</p>
                                </div>
                              </div>
                              <Button variant="outline" size="sm">
                                <Download className="w-4 h-4 mr-2" />
                                Download
                              </Button>
                            </div>
                          )}

                          {formData.documentUrl && (
                            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                <FileText className="w-6 h-6 text-blue-600" />
                                <div>
                                  <p className="font-medium text-gray-900">PDF Document</p>
                                  <p className="text-sm text-gray-600">Read or print</p>
                                </div>
                              </div>
                              <Button variant="outline" size="sm">
                                <Download className="w-4 h-4 mr-2" />
                                Download
                              </Button>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Tags */}
                  {formData.tags && formData.tags.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Tag className="w-5 h-5" />
                          Tags
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex flex-wrap gap-2">
                          {formData.tags.map(tag => (
                            <Badge key={tag} variant="secondary">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              ) : (
                // Edit Mode
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Basic Information */}
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="title">Title *</Label>
                      <Input
                        id="title"
                        value={formData.title}
                        onChange={(e) => handleInputChange('title', e.target.value)}
                        placeholder="Enter teaching title"
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="speaker">Speaker *</Label>
                      <Input
                        id="speaker"
                        value={formData.speaker}
                        onChange={(e) => handleInputChange('speaker', e.target.value)}
                        placeholder="Enter speaker name"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description *</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => handleInputChange('description', e.target.value)}
                      placeholder="Enter teaching description"
                      rows={4}
                      required
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="theme">Theme *</Label>
                      <Select 
                        key={`theme-${themes.length}-${themes.join(',')}`}
                        value={formData.theme} 
                        onValueChange={(value) => handleInputChange('theme', value)}
                        disabled={loadingThemes}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={loadingThemes ? "Loading themes..." : "Select theme"} />
                        </SelectTrigger>
                        <SelectContent>
                          {themes.map(theme => (
                            <SelectItem key={theme} value={theme}>
                              {theme}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="category">Category *</Label>
                      <Select 
                        key={`category-${categories.length}-${categories.join(',')}`}
                        value={formData.category} 
                        onValueChange={(value) => handleInputChange('category', value)}
                        disabled={loadingCategories}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={loadingCategories ? "Loading categories..." : "Select category"} />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map(category => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="featured">Featured Teaching</Label>
                    <div className="flex items-center space-x-2 mt-2">
                      <Switch
                        id="featured"
                        checked={formData.featured}
                        onCheckedChange={(checked) => handleInputChange('featured', checked)}
                      />
                      <span className="text-sm text-gray-600">
                        {formData.featured ? 'Featured' : 'Regular'}
                      </span>
                    </div>
                  </div>

                  {/* Formats Available */}
                  <div className="space-y-4">
                    <Label>Available Formats</Label>
                    <div className="flex gap-2">
                      {formData.formats.hasVideo && (
                        <Badge className="bg-red-100 text-red-800">
                          <Video className="w-3 h-3 mr-1" />
                          Video
                        </Badge>
                      )}
                      {formData.formats.hasAudio && (
                        <Badge className="bg-green-100 text-green-800">
                          <Music className="w-3 h-3 mr-1" />
                          Audio
                        </Badge>
                      )}
                      {formData.formats.hasPdf && (
                        <Badge className="bg-blue-100 text-blue-800">
                          <FileText className="w-3 h-3 mr-1" />
                          PDF
                        </Badge>
                      )}
                      {!formData.formats.hasVideo && !formData.formats.hasAudio && !formData.formats.hasPdf && (
                        <span className="text-sm text-gray-500">No formats added yet</span>
                      )}
                    </div>
                  </div>

                  {/* YouTube Video URL */}
                  <div className="space-y-2">
                    <Label htmlFor="youtubeUrl" className="flex items-center gap-2">
                      <Youtube className="w-4 h-4 text-red-600" />
                      YouTube Video URL
                    </Label>
                    <Input
                      id="youtubeUrl"
                      type="url"
                      value={formData.youtubeUrl}
                      onChange={(e) => handleYouTubeUrlChange(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=..."
                    />
                    {formData.youtubeUrl && extractVideoId(formData.youtubeUrl) && (
                      <div className="mt-2 p-2 bg-gray-50 rounded-lg">
                        <p className="text-sm text-green-600 flex items-center gap-1">
                          <CheckCircle className="w-4 h-4" />
                          Valid YouTube URL detected
                        </p>
                      </div>
                    )}
                  </div>

                  {/* File Uploads */}
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold">Upload Files</h3>
                    
                    <div className="grid md:grid-cols-2 gap-6">
                      <FileUploadZone fileType="thumbnail" label="Thumbnail Image" />
                      <FileUploadZone fileType="audio" label="Audio File" />
                    </div>
                    
                    <FileUploadZone fileType="pdf" label="PDF Document" />
                  </div>

                  {/* Tags */}
                  <div className="space-y-2">
                    <Label>Tags</Label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {formData.tags.map(tag => (
                        <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                          {tag}
                          <X 
                            className="w-3 h-3 cursor-pointer" 
                            onClick={() => removeTag(tag)} 
                          />
                        </Badge>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        placeholder="Add tag..."
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                      />
                      <Button type="button" onClick={addTag} variant="outline">
                        Add Tag
                      </Button>
                    </div>
                  </div>

                  {/* File Upload Status */}
                  {formData.fileUploads.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold">Upload Status</h3>
                      <div className="space-y-2">
                        {formData.fileUploads.map(upload => (
                          <div key={upload.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center space-x-3">
                              {upload.status === 'completed' && <CheckCircle className="w-5 h-5 text-green-500" />}
                              {upload.status === 'uploading' && <Upload className="w-5 h-5 text-blue-500 animate-spin" />}
                              {upload.status === 'error' && <AlertCircle className="w-5 h-5 text-red-500" />}
                              <div>
                                <p className="text-sm font-medium">{upload.name}</p>
                                <p className="text-xs text-gray-500">
                                  {(upload.size / 1024 / 1024).toFixed(2)} MB • {upload.formatType.toUpperCase()}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              {upload.status === 'uploading' && (
                                <Progress value={upload.progress} className="w-20" />
                              )}
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeFileUpload(upload.id)}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Submit Button */}
                  <div className="flex justify-end space-x-4">
                    <Button type="button" variant="outline" onClick={onCancel}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={loading}>
                      {loading ? 'Saving...' : (editingTeaching ? 'Update Teaching' : 'Add Teaching')}
                    </Button>
                  </div>
                </form>
              )}
            </div>

            {/* Theme and Category Manager Sidebar */}
            <div className="space-y-6">
              {showThemeManager && (
                <ThemeManager 
                  onClose={() => setShowThemeManager(false)}
                  onThemesUpdate={handleThemesUpdate}
                />
              )}
              
              {showCategoryManager && (
                <CategoryManager 
                  type="teaching" 
                  onCategoriesUpdate={handleCategoriesUpdate}
                  onClose={() => setShowCategoryManager(false)}
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}