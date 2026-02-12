import React, { useState, useRef, useEffect } from 'react';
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
  X, 
  CheckCircle,
  AlertCircle,
  FileIcon,
  Youtube,
  Bold,
  Italic,
  Link,
  List,
  Quote,
  Eye,
  Settings
} from 'lucide-react';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { useAdminAuth } from '../../utils/adminAuth';
import { toast } from 'sonner@2.0.3';
import { CategoryManager } from './CategoryManager';

interface FileUpload {
  id: string;
  name: string;
  type: string;
  size: number;
  url?: string;
  status: 'uploading' | 'completed' | 'error';
  progress: number;
  formatType: 'thumbnail' | 'pdf' | 'audio';
}

interface BlogPostData {
  title: string;
  excerpt: string;
  content: string;
  author: string;
  category: string;
  featured: boolean;
  image: string;
  youtubeUrl: string;
  audioUrl: string;
  documentUrl: string;
  tags: string[];
  fileUploads: FileUpload[];
  publishDate: string;
  status: 'draft' | 'published';
  formats: {
    hasVideo: boolean;
    hasAudio: boolean;
    hasPdf: boolean;
  };
}

interface AddBlogPostProps {
  onSuccess: () => void;
  onCancel: () => void;
  editingBlog?: any;
}

export function AddBlogPost({ onSuccess, onCancel, editingBlog }: AddBlogPostProps) {
  const { getAccessToken, admin } = useAdminAuth();
  
  const [formData, setFormData] = useState<BlogPostData>({
    title: editingBlog?.title || '',
    excerpt: editingBlog?.excerpt || '',
    content: editingBlog?.content || '',
    author: editingBlog?.author || '',
    category: editingBlog?.category || '',
    featured: editingBlog?.featured || false,
    image: editingBlog?.image || '',
    youtubeUrl: editingBlog?.youtubeUrl || '',
    audioUrl: editingBlog?.audioUrl || '',
    documentUrl: editingBlog?.documentUrl || '',
    tags: editingBlog?.tags || [],
    fileUploads: [],
    publishDate: editingBlog?.date || new Date().toISOString().split('T')[0],
    status: editingBlog?.status || 'draft',
    formats: editingBlog?.formats || {
      hasVideo: false,
      hasAudio: false,
      hasPdf: false
    }
  });

  // Check if user is moderator (view-only)
  const isModerator = admin?.role === 'moderator';

  const [categories, setCategories] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [previewMode, setPreviewMode] = useState(isModerator); // Start in preview mode for moderators
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  // Load categories on component mount
  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoadingCategories(true);
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/categories/blog`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      } else {
        // Fallback categories
        setCategories(['Events', 'Teaching', 'Community', 'Youth', 'Missions']);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      setCategories(['Events', 'Teaching', 'Community', 'Youth', 'Missions']);
    } finally {
      setLoadingCategories(false);
    }
  };

  const handleCategoriesUpdate = (newCategories: string[]) => {
    console.log('AddBlogPost received category update:', newCategories);
    setCategories(newCategories);
    // Don't close the manager - let user close it manually
    // Refresh categories from server to ensure dropdown is updated
    setTimeout(() => {
      console.log('Refreshing categories from server...');
      fetchCategories();
    }, 100);
  };

  const fileTypes = {
    thumbnail: { icon: Image, accept: 'image/*', label: 'Thumbnail Image' },
    pdf: { icon: FileText, accept: '.pdf', label: 'PDF Document' },
    audio: { icon: Video, accept: 'audio/*', label: 'Audio File' }
  };

  const handleInputChange = (field: keyof BlogPostData, value: any) => {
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

  const handleFileUpload = async (file: File, fileType: 'thumbnail' | 'pdf' | 'audio') => {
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
            type: `blog-${fileType}`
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
          handleInputChange('image', result.url);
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
      
      console.error('Upload error:', error);
    }
  };

  const handleDrop = (e: React.DragEvent, fileType: 'thumbnail' | 'pdf' | 'audio') => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    files.forEach(file => handleFileUpload(file, fileType));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, fileType: 'thumbnail' | 'pdf' | 'audio') => {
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
        handleInputChange('image', '');
      }
    }
  };

  // Function to remove existing files (for edit mode)
  const removeExistingFile = (fileType: 'thumbnail' | 'pdf' | 'audio') => {
    setFormData(prev => {
      const newFormData = { ...prev };
      
      if (fileType === 'audio') {
        newFormData.audioUrl = '';
        newFormData.formats.hasAudio = false;
      } else if (fileType === 'pdf') {
        newFormData.documentUrl = '';
        newFormData.formats.hasPdf = false;
      } else if (fileType === 'thumbnail') {
        newFormData.image = '';
      }
      
      return newFormData;
    });
    
    toast.success(`${fileType.charAt(0).toUpperCase() + fileType.slice(1)} file removed`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.content || !formData.author || !formData.category) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);

    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        toast.error('Authentication required');
        return;
      }
      const blogPostData = {
        title: formData.title,
        excerpt: formData.excerpt || formData.content.substring(0, 150) + '...',
        content: formData.content,
        author: formData.author,
        category: formData.category,
        featured: formData.featured,
        image: formData.image,
        youtubeUrl: formData.youtubeUrl,
        audioUrl: formData.audioUrl,
        documentUrl: formData.documentUrl,
        tags: formData.tags,
        date: formData.publishDate,
        status: formData.status,
        formats: formData.formats,
        attachments: formData.fileUploads.filter(f => f.status === 'completed').map(f => ({
          name: f.name,
          url: f.url,
          type: f.type,
          size: f.size,
          formatType: f.formatType
        }))
      };

      const url = editingBlog 
        ? `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/blog/${editingBlog.id}`
        : `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/blog`;

      const response = await fetch(url, {
        method: editingBlog ? 'PUT' : 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(blogPostData)
      });

      if (response.ok) {
        toast.success(editingBlog ? 'Blog post updated successfully!' : 'Blog post saved successfully!');
        onSuccess();
      } else {
        throw new Error(editingBlog ? 'Failed to update blog post' : 'Failed to save blog post');
      }
    } catch (error) {
      toast.error(editingBlog ? 'Failed to update blog post' : 'Failed to save blog post');
      console.error('Submit error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Rich text formatting functions
  const insertFormatting = (prefix: string, suffix: string = '') => {
    const textarea = contentRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    const newText = prefix + selectedText + suffix;
    
    const newContent = 
      textarea.value.substring(0, start) + 
      newText + 
      textarea.value.substring(end);
    
    handleInputChange('content', newContent);
    
    // Reset cursor position
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selectedText.length);
    }, 0);
  };

  const FileUploadZone = ({ fileType, label }: { fileType: 'thumbnail' | 'pdf' | 'audio'; label: string }) => {
    const config = fileTypes[fileType];
    const Icon = config.icon;
    const hasFile = formData.fileUploads.some(f => f.formatType === fileType && f.status === 'completed');
    
    // Check for existing files in edit mode
    const existingFileUrl = fileType === 'audio' ? formData.audioUrl : 
                           fileType === 'pdf' ? formData.documentUrl : 
                           fileType === 'thumbnail' ? formData.image : null;
    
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
              id={`blog-file-${fileType}`}
            />
            <label htmlFor={`blog-file-${fileType}`}>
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
              id={`blog-file-replace-${fileType}`}
            />
            <label htmlFor={`blog-file-replace-${fileType}`}>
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
    <div className="max-w-6xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>{editingBlog ? 'Edit Blog Post' : 'Create New Blog Post'}</span>
            <div className="flex items-center gap-2">
              <Button 
                type="button" 
                variant="outline" 
                size="sm"
                onClick={() => setShowCategoryManager(!showCategoryManager)}
              >
                <Settings className="w-4 h-4 mr-2" />
                Manage Categories
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setPreviewMode(!previewMode)}
              >
                <Eye className="w-4 h-4 mr-2" />
                {previewMode ? 'Edit' : 'Preview'}
              </Button>
              <Button variant="outline" onClick={onCancel}>
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid lg:grid-cols-4 gap-6">
            <div className={`space-y-6 ${showCategoryManager ? 'lg:col-span-3' : 'lg:col-span-4'}`}>
              {previewMode ? (
                // Preview Mode
                <div className="prose max-w-none">
                  <h1>{formData.title || 'Blog Post Title'}</h1>
                  {formData.image && (
                    <img src={formData.image} alt={formData.title} className="w-full h-64 object-cover rounded-lg" />
                  )}
                  {formData.youtubeUrl && extractVideoId(formData.youtubeUrl) && (
                    <div className="my-6">
                      <iframe
                        width="100%"
                        height="400"
                        src={`https://www.youtube.com/embed/${extractVideoId(formData.youtubeUrl)}`}
                        title="YouTube video"
                        className="rounded-lg"
                        allowFullScreen
                      />
                    </div>
                  )}
                  <p className="text-gray-600 italic">{formData.excerpt}</p>
                  <div className="whitespace-pre-wrap">{formData.content}</div>
                  
                  {/* Available Formats */}
                  {(formData.formats.hasVideo || formData.formats.hasAudio || formData.formats.hasPdf) && (
                    <div className="mt-6">
                      <h3>Available Formats:</h3>
                      <div className="flex gap-2 mt-2">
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
                      </div>
                    </div>
                  )}
                  
                  {formData.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      {formData.tags.map(tag => (
                        <Badge key={tag} variant="secondary">{tag}</Badge>
                      ))}
                    </div>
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
                        placeholder="Enter blog post title"
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="author">Author *</Label>
                      <Input
                        id="author"
                        value={formData.author}
                        onChange={(e) => handleInputChange('author', e.target.value)}
                        placeholder="Enter author name"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="excerpt">Excerpt</Label>
                    <Textarea
                      id="excerpt"
                      value={formData.excerpt}
                      onChange={(e) => handleInputChange('excerpt', e.target.value)}
                      placeholder="Brief description for preview..."
                      rows={2}
                    />
                  </div>

                  <div className="grid md:grid-cols-3 gap-6">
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

                    <div className="space-y-2">
                      <Label htmlFor="publishDate">Publish Date</Label>
                      <Input
                        id="publishDate"
                        type="date"
                        value={formData.publishDate}
                        onChange={(e) => handleInputChange('publishDate', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="status">Status</Label>
                      <Select 
                        value={formData.status} 
                        onValueChange={(value: 'draft' | 'published') => handleInputChange('status', value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="published">Published</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Featured Toggle */}
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="featured"
                      checked={formData.featured}
                      onCheckedChange={(checked) => handleInputChange('featured', checked)}
                    />
                    <Label htmlFor="featured">Featured Blog Post</Label>
                  </div>

                  {/* YouTube Video URL */}
                  <div className="space-y-2">
                    <Label htmlFor="youtubeUrl" className="flex items-center gap-2">
                      <Youtube className="w-4 h-4 text-red-600" />
                      YouTube Video URL (Optional)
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

                  {/* Rich Text Content */}
                  <div className="space-y-4">
                    <Label>Content *</Label>
                    
                    {/* Formatting Toolbar */}
                    <div className="flex items-center gap-2 p-2 border rounded-lg bg-gray-50">
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm"
                        onClick={() => insertFormatting('**', '**')}
                        title="Bold"
                      >
                        <Bold className="w-4 h-4" />
                      </Button>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm"
                        onClick={() => insertFormatting('*', '*')}
                        title="Italic"
                      >
                        <Italic className="w-4 h-4" />
                      </Button>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm"
                        onClick={() => insertFormatting('[Link Text](', ')')}
                        title="Link"
                      >
                        <Link className="w-4 h-4" />
                      </Button>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm"
                        onClick={() => insertFormatting('- ', '')}
                        title="List"
                      >
                        <List className="w-4 h-4" />
                      </Button>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm"
                        onClick={() => insertFormatting('> ', '')}
                        title="Quote"
                      >
                        <Quote className="w-4 h-4" />
                      </Button>
                    </div>

                    <Textarea
                      ref={contentRef}
                      value={formData.content}
                      onChange={(e) => handleInputChange('content', e.target.value)}
                      placeholder="Write your blog post content here... You can use markdown formatting."
                      rows={12}
                      required
                    />
                    <p className="text-xs text-gray-500">
                      Supports basic markdown: **bold**, *italic*, [links](url), - lists, {'>'}quotes
                    </p>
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

                  {/* File Uploads */}
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold">Upload Files (Optional)</h3>
                    
                    <div className="grid md:grid-cols-2 gap-6">
                      <FileUploadZone fileType="thumbnail" label="Thumbnail Image" />
                      <FileUploadZone fileType="audio" label="Audio File" />
                    </div>
                    
                    <FileUploadZone fileType="pdf" label="PDF Document" />
                  </div>

                  {/* URL Input for Featured Image (fallback) */}
                  {!formData.image && !formData.fileUploads.some(f => f.formatType === 'thumbnail' && f.status === 'completed') && (
                    <div className="space-y-2">
                      <Label htmlFor="imageUrl">Featured Image URL (Alternative to upload)</Label>
                      <Input
                        id="imageUrl"
                        type="url"
                        value={formData.image}
                        onChange={(e) => handleInputChange('image', e.target.value)}
                        placeholder="https://example.com/image.jpg"
                      />
                    </div>
                  )}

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
                      {loading ? 'Saving...' : (editingBlog ? 'Update Blog Post' : 'Create Blog Post')}
                    </Button>
                  </div>
                </form>
              )}
            </div>

            {/* Category Manager Sidebar */}
            <div className="space-y-6">
              {showCategoryManager && (
                <CategoryManager 
                  type="blog" 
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