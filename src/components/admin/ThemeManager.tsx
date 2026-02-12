import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Plus, Trash2, BookOpen, X, Check } from 'lucide-react';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { useAdminAuth } from '../../utils/adminAuth';
import { toast } from 'sonner@2.0.3';
import { ConfirmationModal } from '../ui/confirmation-modal';

interface ThemeManagerProps {
  onClose?: () => void;
  onThemesUpdate?: (themes: string[]) => void;
}

export function ThemeManager({ onClose, onThemesUpdate }: ThemeManagerProps = {}) {
  const { getAccessToken } = useAdminAuth();
  const [themes, setThemes] = useState<string[]>([]);
  const [newTheme, setNewTheme] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  
  // Confirmation Modal State
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    themeName: string | null;
  }>({
    isOpen: false,
    themeName: null
  });

  useEffect(() => {
    fetchThemes();
  }, []);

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
        setThemes(data.filter((theme: string) => theme !== 'all'));
      } else {
        console.error('Failed to fetch themes');
        setThemes(['Marriage', 'Wisdom', 'Foundation']);
      }
    } catch (error) {
      console.error('Error fetching themes:', error);
      setThemes(['Marriage', 'Wisdom', 'Foundation']);
    } finally {
      setFetchLoading(false);
    }
  };

  const addTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTheme.trim()) {
      toast.error('Please enter a theme name');
      return;
    }

    if (themes.some(theme => theme.toLowerCase() === newTheme.toLowerCase())) {
      toast.error('Theme already exists');
      return;
    }

    const updatedThemes = [...themes, newTheme.trim()];
    setLoading(true);
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        toast.error('Authentication required');
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/themes/teachings`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ themes: updatedThemes })
        }
      );

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Theme added successfully:', result);
        setThemes(updatedThemes);
        setNewTheme('');
        toast.success('Theme added successfully');
        console.log('Theme added, updated list:', updatedThemes);
        // Notify parent component to update its theme list
        if (onThemesUpdate) {
          console.log('🔄 Notifying parent component of theme update');
          onThemesUpdate(updatedThemes);
        }
      } else {
        const errorData = await response.json();
        console.error('❌ Failed to add theme:', errorData);
        toast.error(errorData.error || 'Failed to add theme');
      }
    } catch (error) {
      console.error('Error adding theme:', error);
      toast.error('Failed to add theme');
    } finally {
      setLoading(false);
    }
  };

  const initiateDelete = (themeName: string) => {
    setDeleteConfirmation({
      isOpen: true,
      themeName
    });
  };

  const performDelete = async () => {
    const themeName = deleteConfirmation.themeName;
    if (!themeName) return;

    const updatedThemes = themes.filter(theme => theme !== themeName);
    setLoading(true);
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        toast.error('Authentication required');
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/themes/teachings`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ themes: updatedThemes })
        }
      );

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Theme deleted successfully:', result);
        setThemes(updatedThemes);
        toast.success('Theme deleted successfully');
        console.log('Theme deleted, updated list:', updatedThemes);
        // Notify parent component to update its theme list
        if (onThemesUpdate) {
          console.log('🔄 Notifying parent component of theme deletion');
          onThemesUpdate(updatedThemes);
        }
      } else {
        const errorData = await response.json();
        console.error('❌ Failed to delete theme:', errorData);
        toast.error(errorData.error || 'Failed to delete theme');
      }
    } catch (error) {
      console.error('Error deleting theme:', error);
      toast.error('Failed to delete theme');
    } finally {
      setLoading(false);
      setDeleteConfirmation({ isOpen: false, themeName: null });
    }
  };

  if (fetchLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BookOpen className="w-5 h-5 mr-2" />
            Teaching Themes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-8 bg-gray-200 rounded"></div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center">
            <BookOpen className="w-5 h-5 mr-2" />
            Teaching Themes
          </span>
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </CardTitle>
        <p className="text-sm text-gray-600">
          Manage the main themes for teachings. Themes are the primary filters for organizing content.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add New Theme */}
        <form onSubmit={addTheme} className="flex gap-2">
          <Input
            type="text"
            placeholder="Enter theme name..."
            value={newTheme}
            onChange={(e) => setNewTheme(e.target.value)}
            disabled={loading}
          />
          <Button type="submit" disabled={loading || !newTheme.trim()}>
            {loading ? (
              <Check className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Plus className="w-4 h-4 mr-2" />
            )}
            Add
          </Button>
        </form>

        {/* Existing Themes */}
        <div className="space-y-2">
          <h4 className="font-medium text-gray-900">Current Themes</h4>
          <div className="space-y-2">
            {themes.length === 0 ? (
              <p className="text-gray-500 text-sm">No themes available</p>
            ) : (
              themes.map((theme) => (
                <div key={theme} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline" className="bg-blue-50 text-blue-700">
                      {theme}
                    </Badge>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => initiateDelete(theme)}
                    disabled={loading}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </CardContent>
      
      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteConfirmation.isOpen}
        onClose={() => setDeleteConfirmation({ isOpen: false, themeName: null })}
        onConfirm={performDelete}
        title="Delete Theme"
        message={`Are you sure you want to delete the theme "${deleteConfirmation.themeName}"?`}
        confirmLabel="Delete"
        variant="destructive"
        isLoading={loading}
        processingText="Deleting..."
      />
    </Card>
  );
}
