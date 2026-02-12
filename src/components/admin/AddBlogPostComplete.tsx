import React, { useState, useRef } from 'react';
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
  formatType: 'image' | 'document';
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
  tags: string[];
  fileUploads: FileUpload[];
  publishDate: string;
  status: 'draft' | 'published';
  formats: {
    hasVideo: boolean;
    hasDocument: boolean;
  };
}

interface AddBlogPostProps {
  onSuccess: () => void;
  onCancel: () => void;
  editingBlog?: any;
}

export function AddBlogPost({ onSuccess, onCancel, editingBlog }: AddBlogPostProps) {
  const [formData, setFormData] = useState<BlogPostData>({
    title: editingBlog?.title || '',
    excerpt: editingBlog?.excerpt || '',
    content: editingBlog?.content || '',
    author: editingBlog?.author || '',
    category: editingBlog?.category || '',
    featured: editingBlog?.featured || false,
    image: editingBlog?.image || '',
    youtubeUrl: editingBlog?.youtubeUrl || '',
    tags: editingBlog?.tags || [],
    fileUploads: [],
    publishDate: editingBlog?.date || new Date().toISOString().split('T')[0],
    status: editingBlog?.status || 'draft',
    formats: editingBlog?.formats || {
      hasVideo: false,
      hasDocument: false
    }
  });

  const [categories, setCategories] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  // Load categories on component mount
  React.useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoadingCategories(true);
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/categories/blogs`,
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
        setCategories(['Ministry Updates', 'Teaching', 'Events', 'Community', 'Prayer', 'Announcements']);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      setCategories(['Ministry Updates', 'Teaching', 'Events', 'Community', 'Prayer', 'Announcements']);
    } finally {
      setLoadingCategories(false);
    }
  };

  const handleCategoriesUpdate = (newCategories: string[]) => {
    setCategories(newCategories);
    setShowCategoryManager(false);
    // Refresh categories from server to ensure dropdown is updated
    setTimeout(() => fetchCategories(), 100);
  };

  const fileTypes = {
    image: { icon: Image, accept: 'image/*', label: 'Featured Image' },
    document: { icon: FileIcon, accept: '.doc,.docx,.pdf,.txt', label: 'Document' }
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.content || !formData.author || !formData.category) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);

    try {
      const blogPostData = {
        title: formData.title,
        excerpt: formData.excerpt || formData.content.substring(0, 150) + '...',
        content: formData.content,
        author: formData.author,
        category: formData.category,
        featured: formData.featured,
        image: formData.image,
        youtubeUrl: formData.youtubeUrl,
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
          'Authorization': `Bearer ${publicAnonKey}`,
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
                  {(formData.formats.hasVideo || formData.formats.hasDocument) && (
                    <div className="mt-6">
                      <h3>Available Formats:</h3>
                      <div className="flex gap-2 mt-2">
                        {formData.formats.hasVideo && (
                          <Badge className="bg-red-100 text-red-800">
                            <Video className="w-3 h-3 mr-1" />
                            Video
                          </Badge>
                        )}
                        {formData.formats.hasDocument && (
                          <Badge className="bg-blue-100 text-blue-800">
                            <FileText className="w-3 h-3 mr-1" />
                            Document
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
                        value={formData.category} 
                        onValueChange={(value) => handleInputChange('category', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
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

                  {/* URL Input for Featured Image */}
                  <div className="space-y-2">
                    <Label htmlFor="imageUrl">Featured Image URL</Label>
                    <Input
                      id="imageUrl"
                      type="url"
                      value={formData.image}
                      onChange={(e) => handleInputChange('image', e.target.value)}
                      placeholder="https://example.com/image.jpg"
                    />
                  </div>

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