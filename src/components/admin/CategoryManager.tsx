import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { 
  Plus, 
  X, 
  Trash2, 
  Check,
  AlertCircle
} from 'lucide-react';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { useAdminAuth } from '../../utils/adminAuth';
import { toast } from 'sonner@2.0.3';
import { ConfirmationModal } from '../ui/confirmation-modal';

interface Category {
  id: string;
  name: string;
  type: 'teaching' | 'blog';
  createdAt: string;
  usageCount: number;
}

interface CategoryManagerProps {
  type: 'teaching' | 'blog';
  onCategoriesUpdate: (categories: string[]) => void;
  onClose?: () => void;
}

export function CategoryManager({ type, onCategoriesUpdate, onClose }: CategoryManagerProps) {
  const { getAccessToken } = useAdminAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Confirmation Modal State
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    categoryId: string | null;
    categoryName: string | null;
  }>({
    isOpen: false,
    categoryId: null,
    categoryName: null
  });
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, [type]);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const endpoint = type === 'teaching' ? 'teachings' : 'blog';
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/categories/${endpoint}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const categoryNames = await response.json();
        const categoryObjects = categoryNames.map((name: string, index: number) => ({
          id: `cat-${index}`,
          name,
          type,
          createdAt: new Date().toISOString(),
          usageCount: 0
        }));
        setCategories(categoryObjects);
        onCategoriesUpdate(categoryNames);
      } else {
        // Fallback to default categories
        const defaultCategories = type === 'teaching' 
          ? ['Faith Series', 'Prayer', 'Purpose', 'Biblical Studies', 'Youth Ministry', 'Marriage & Family', 'Leadership', 'Worship', 'Discipleship', 'Other']
          : ['Ministry Updates', 'Teaching', 'Events', 'Community', 'Prayer', 'Youth Ministry', 'Announcements', 'Testimonies', 'Devotional', 'Other'];
        
        const fallbackCats = defaultCategories.map((name, index) => ({
          id: `default-${index}`,
          name,
          type,
          createdAt: new Date().toISOString(),
          usageCount: 0
        }));
        
        setCategories(fallbackCats);
        onCategoriesUpdate(defaultCategories);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      // Use fallback categories
      const defaultCategories = type === 'teaching' 
        ? ['Faith Series', 'Prayer', 'Purpose', 'Biblical Studies', 'Youth Ministry', 'Marriage & Family', 'Leadership', 'Worship', 'Discipleship', 'Other']
        : ['Ministry Updates', 'Teaching', 'Events', 'Community', 'Prayer', 'Youth Ministry', 'Announcements', 'Testimonies', 'Devotional', 'Other'];
      
      const fallbackCats = defaultCategories.map((name, index) => ({
        id: `default-${index}`,
        name,
        type,
        createdAt: new Date().toISOString(),
        usageCount: 0
      }));
      
      setCategories(fallbackCats);
      onCategoriesUpdate(defaultCategories);
    } finally {
      setLoading(false);
    }
  };

  const addCategory = async () => {
    if (!newCategoryName.trim()) {
      toast.error('Please enter a category name');
      return;
    }

    if (categories.some(cat => cat.name.toLowerCase() === newCategoryName.trim().toLowerCase())) {
      toast.error('Category already exists');
      return;
    }

    const newCategory: Category = {
      id: `cat-${Date.now()}`,
      name: newCategoryName.trim(),
      type,
      createdAt: new Date().toISOString(),
      usageCount: 0
    };
    
    const updatedCategories = [...categories, newCategory];
    const categoryNames = updatedCategories.map(cat => cat.name);

    setSaving(true);
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        toast.error('Authentication required');
        return;
      }

      const endpoint = type === 'teaching' ? 'teachings' : 'blog';
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/categories/${endpoint}`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ categories: categoryNames })
        }
      );

      if (response.ok) {
        setCategories(updatedCategories);
        onCategoriesUpdate(categoryNames);
        setNewCategoryName('');
        toast.success('Category added successfully');
        console.log('Category added, updated list:', categoryNames);
      } else {
        const errorData = await response.json();
        console.error('Failed to add category:', errorData);
        toast.error(errorData.error || 'Failed to add category');
      }
    } catch (error) {
      console.error('Error adding category:', error);
      toast.error('Failed to add category');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = (categoryId: string, categoryName: string) => {
    if (categoryName === 'Other') {
      toast.error('Cannot delete the "Other" category');
      return;
    }
    setDeleteConfirmation({
      isOpen: true,
      categoryId,
      categoryName
    });
  };

  const handleConfirmDelete = async () => {
    const { categoryId, categoryName } = deleteConfirmation;
    if (!categoryId || !categoryName) return;

    setIsDeleting(true);

    const updatedCategories = categories.filter(cat => cat.id !== categoryId);
    const categoryNames = updatedCategories.map(cat => cat.name);

    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        toast.error('Authentication required');
        return;
      }

      const endpoint = type === 'teaching' ? 'teachings' : 'blog';
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/categories/${endpoint}`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ categories: categoryNames })
        }
      );

      if (response.ok) {
        setCategories(updatedCategories);
        onCategoriesUpdate(categoryNames);
        toast.success('Category deleted successfully');
        console.log('Category deleted, updated list:', categoryNames);
      } else {
        const errorData = await response.json();
        console.error('Failed to delete category:', errorData);
        toast.error(errorData.error || 'Failed to delete category');
      }
    } catch (error) {
      console.error('Error deleting category:', error);
      toast.error('Failed to delete category');
    } finally {
      setIsDeleting(false);
      setDeleteConfirmation({ isOpen: false, categoryId: null, categoryName: null });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addCategory();
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">
            {type === 'teaching' ? 'Teaching' : 'Blog'} Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm flex items-center justify-between">
          <span className="flex items-center gap-2">
            {type === 'teaching' ? 'Teaching' : 'Blog'} Categories
            <Badge variant="secondary">{categories.length}</Badge>
          </span>
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-6 w-6 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add new category */}
        <div className="flex gap-2">
          <Input
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Enter new category name"
            onKeyPress={handleKeyPress}
            className="flex-1"
          />
          <Button 
            onClick={addCategory} 
            disabled={saving || !newCategoryName.trim()}
            size="sm"
          >
            {saving ? (
              <Check className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
          </Button>
        </div>

        {/* Category list */}
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {categories.map((category) => (
            <div key={category.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  {category.name}
                </Badge>
                {category.usageCount > 0 && (
                  <span className="text-xs text-gray-500">
                    {category.usageCount} {category.usageCount === 1 ? 'item' : 'items'}
                  </span>
                )}
              </div>
              
              {category.name !== 'Other' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteClick(category.id, category.name)}
                  className="text-red-600 hover:text-red-700 p-1 h-auto"
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              )}
            </div>
          ))}
        </div>

        {categories.length === 0 && (
          <div className="text-center py-4 text-gray-500">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-400" />
            <p className="text-sm">No categories yet</p>
            <p className="text-xs">Add your first category above</p>
          </div>
        )}
      </CardContent>

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteConfirmation.isOpen}
        onClose={() => setDeleteConfirmation({ isOpen: false, categoryId: null, categoryName: null })}
        onConfirm={handleConfirmDelete}
        title="Delete Category"
        message={`Are you sure you want to delete the category "${deleteConfirmation.categoryName}"?`}
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isDeleting}
        processingText="Deleting..."
      />
    </Card>
  );
}
