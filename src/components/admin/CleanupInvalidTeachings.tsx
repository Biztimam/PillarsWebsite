import React, { useState } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { AlertCircle, Trash2, CheckCircle } from 'lucide-react';
import { projectId } from '../../utils/supabase/info';
import { useAdminAuth } from '../../utils/adminAuth';
import { toast } from 'sonner@2.0.3';
import { ConfirmationModal } from '../ui/confirmation-modal';

export function CleanupInvalidTeachings() {
  const { getAccessToken, admin } = useAdminAuth();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ deletedIds: string[]; message: string } | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  // Only super admins can use this utility
  const isSuperAdmin = admin?.role === 'super_admin';

  const initiateCleanup = () => {
    setIsConfirmOpen(true);
  };

  const handleCleanup = async () => {
    setLoading(true);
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
        const data = await response.json();
        setResult(data);
        toast.success(data.message);
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to cleanup invalid teachings');
      }
    } catch (error) {
      console.error('Error cleaning up invalid teachings:', error);
      toast.error('Failed to cleanup invalid teachings');
    } finally {
      setLoading(false);
      setIsConfirmOpen(false);
    }
  };

  if (!isSuperAdmin) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-yellow-600" />
            Cleanup Invalid Teachings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600">
            This utility is only available to super administrators.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-yellow-600" />
          Cleanup Invalid Teachings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-yellow-900 mb-2">What this does:</p>
              <ul className="list-disc list-inside space-y-1 text-yellow-800">
                <li>Finds teachings with missing or invalid required fields</li>
                <li>Deletes teachings with invalid dates</li>
                <li>Removes associated files from storage</li>
                <li>This action cannot be undone</li>
              </ul>
            </div>
          </div>
        </div>

        {result && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-green-900">{result.message}</p>
                {result.deletedIds.length > 0 && (
                  <p className="text-green-700 mt-1">
                    Deleted {result.deletedIds.length} invalid teaching(s)
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <Button
          onClick={initiateCleanup}
          disabled={loading}
          variant="destructive"
          className="w-full"
        >
          {loading ? (
            'Cleaning up...'
          ) : (
            <>
              <Trash2 className="w-4 h-4 mr-2" />
              Cleanup Invalid Teachings
            </>
          )}
        </Button>

        <p className="text-xs text-gray-500">
          ⚠️ Use this utility to remove teachings that were accidentally created with incomplete data.
        </p>
      </CardContent>

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleCleanup}
        title="Cleanup Invalid Teachings"
        message="This will delete all teachings with invalid or missing data (title, description, speaker, theme, category, or invalid dates). This action cannot be undone. Continue?"
        confirmLabel="Cleanup"
        variant="destructive"
        isLoading={loading}
        processingText="Cleaning up..."
      />
    </Card>
  );
}
