import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { 
  Users, 
  Mail, 
  Calendar,
  Search,
  Trash2,
  Download,
  Loader2,
  AlertTriangle,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { Alert, AlertDescription } from '../ui/alert';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { useAdminAuth } from '../../utils/adminAuth';
import { ConfirmationModal } from '../ui/confirmation-modal';
import { CustomPagination } from '../ui/custom-pagination';

interface Subscriber {
  id: string;
  email: string;
  name: string;
  timestamp: string;
  status: 'active' | 'unsubscribed';
}

interface SubscriberManagementProps {
  onBack?: () => void;
}

export function SubscriberManagement({ onBack }: SubscriberManagementProps) {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [filteredSubscribers, setFilteredSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    unsubscribed: 0
  });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Confirmation Modal State
  const [confirmation, setConfirmation] = useState<{
    isOpen: boolean;
    type: 'unsubscribe' | 'delete' | null;
    subscriberId: string | null;
    email: string | null;
  }>({
    isOpen: false,
    type: null,
    subscriberId: null,
    email: null
  });
  const [isProcessing, setIsProcessing] = useState(false);

  const { getAccessToken } = useAdminAuth();

  useEffect(() => {
    loadSubscribers();
  }, []);

  useEffect(() => {
    filterSubscribers();
  }, [subscribers, searchQuery]);

  const loadSubscribers = async () => {
    try {
      setLoading(true);
      setError('');
      const token = await getAccessToken();
      
      if (!token) {
        setError('Authentication required');
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/subscribers`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      // Check response status before parsing JSON
      if (!response.ok) {
        const contentType = response.headers.get('content-type');
        let errorMessage = 'Failed to load subscribers';
        
        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } else {
          // Non-JSON response (likely HTML error page)
          const text = await response.text();
          console.error('Non-JSON response while loading subscribers:', text);
          errorMessage = `Server error (${response.status}): ${response.statusText}`;
        }
        
        setError(errorMessage);
        return;
      }

      const data = await response.json();
      setSubscribers(data.subscribers || []);
      updateStats(data.subscribers || []);
    } catch (error) {
      console.error('Error loading subscribers:', error);
      setError('Failed to load subscribers: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const updateStats = (subs: Subscriber[]) => {
    setStats({
      total: subs.length,
      active: subs.filter(s => s.status === 'active').length,
      unsubscribed: subs.filter(s => s.status === 'unsubscribed').length
    });
  };

  const filterSubscribers = () => {
    let filtered = subscribers;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(sub => 
        sub.email.toLowerCase().includes(query) ||
        sub.name.toLowerCase().includes(query)
      );
    }
    setFilteredSubscribers(filtered);
    setCurrentPage(1); // Reset to page 1 on search
  };

  const initiateUnsubscribe = (subscriberId: string, email: string) => {
    setConfirmation({
      isOpen: true,
      type: 'unsubscribe',
      subscriberId,
      email
    });
  };

  const performUnsubscribe = async () => {
    const { subscriberId, email } = confirmation;
    if (!subscriberId || !email) return;

    setIsProcessing(true);

    try {
      const token = await getAccessToken();
      
      if (!token) {
        setError('Authentication required');
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/subscribers/${subscriberId}/unsubscribe`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        setSuccess(`${email} has been unsubscribed successfully`);
        await loadSubscribers();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to unsubscribe');
      }
    } catch (error) {
      console.error('Error unsubscribing:', error);
      setError('Failed to unsubscribe');
    } finally {
      setIsProcessing(false);
      setConfirmation({ isOpen: false, type: null, subscriberId: null, email: null });
    }
  };

  const handleResubscribe = async (subscriberId: string, email: string) => {
    try {
      const token = await getAccessToken();
      
      if (!token) {
        setError('Authentication required');
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/subscribers/${subscriberId}/resubscribe`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        setSuccess(`${email} has been resubscribed successfully`);
        await loadSubscribers();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to resubscribe');
      }
    } catch (error) {
      console.error('Error resubscribing:', error);
      setError('Failed to resubscribe');
    }
  };

  const initiateDelete = (subscriberId: string, email: string) => {
    setConfirmation({
      isOpen: true,
      type: 'delete',
      subscriberId,
      email
    });
  };

  const performDelete = async () => {
    const { subscriberId, email } = confirmation;
    if (!subscriberId || !email) return;

    setIsProcessing(true);

    try {
      const token = await getAccessToken();
      
      if (!token) {
        setError('Authentication required');
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/subscribers/${subscriberId}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        setSuccess(`${email} has been deleted successfully`);
        await loadSubscribers();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to delete subscriber');
      }
    } catch (error) {
      console.error('Error deleting subscriber:', error);
      setError('Failed to delete subscriber');
    } finally {
      setIsProcessing(false);
      setConfirmation({ isOpen: false, type: null, subscriberId: null, email: null });
    }
  };

  const handleConfirmAction = () => {
    if (confirmation.type === 'unsubscribe') {
      performUnsubscribe();
    } else if (confirmation.type === 'delete') {
      performDelete();
    }
  };

  const exportToCSV = () => {
    const csvContent = [
      ['Email', 'Name', 'Status', 'Subscribed Date'].join(','),
      ...subscribers.map(sub => [
        sub.email,
        sub.name || '',
        sub.status,
        new Date(sub.timestamp).toLocaleDateString()
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `subscribers-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Pagination calculations
  const totalPages = Math.ceil(filteredSubscribers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedSubscribers = filteredSubscribers.slice(startIndex, endIndex);

  return (
    <div className="space-y-6">
      {/* Header removed to prevent title duplication */}
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">{success}</AlertDescription>
        </Alert>
      )}

      {/* Statistics Cards */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Subscribers</p>
                <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Active Subscribers</p>
                <p className="text-3xl font-bold text-green-600">{stats.active}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Unsubscribed</p>
                <p className="text-3xl font-bold text-red-600">{stats.unsubscribed}</p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <XCircle className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                type="text"
                placeholder="Search by email or name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-full"
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={exportToCSV} variant="outline" disabled={subscribers.length === 0}>
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
              <Button onClick={loadSubscribers} variant="outline">
                Refresh
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Subscribers List */}
      <Card>
        <CardHeader>
          <CardTitle>
            Subscribers ({filteredSubscribers.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
          ) : filteredSubscribers.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {searchQuery ? 'No subscribers found' : 'No subscribers yet'}
              </h3>
              <p className="text-gray-600">
                {searchQuery ? 'Try a different search term' : 'Subscribers will appear here once they sign up'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {paginatedSubscribers.map((subscriber) => (
                <div
                  key={subscriber.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center space-x-4 flex-1">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      subscriber.status === 'active' ? 'bg-green-100' : 'bg-red-100'
                    }`}>
                      <Mail className={`w-5 h-5 ${
                        subscriber.status === 'active' ? 'text-green-600' : 'text-red-600'
                      }`} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium text-gray-900">{subscriber.email}</span>
                        <Badge variant={subscriber.status === 'active' ? 'default' : 'secondary'}>
                          {subscriber.status}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        {subscriber.name && (
                          <span>{subscriber.name}</span>
                        )}
                        <span className="flex items-center">
                          <Calendar className="w-3 h-3 mr-1" />
                          {new Date(subscriber.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {subscriber.status === 'active' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => initiateUnsubscribe(subscriber.id, subscriber.email)}
                      >
                        Unsubscribe
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleResubscribe(subscriber.id, subscriber.email)}
                      >
                        Resubscribe
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => initiateDelete(subscriber.id, subscriber.email)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}

              <CustomPagination
                currentPage={currentPage}
                totalItems={filteredSubscribers.length}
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
        onClose={() => setConfirmation({ isOpen: false, type: null, subscriberId: null, email: null })}
        onConfirm={handleConfirmAction}
        title={confirmation.type === 'unsubscribe' ? 'Unsubscribe User' : 'Delete Subscriber'}
        message={
          confirmation.type === 'unsubscribe' 
            ? `Are you sure you want to unsubscribe ${confirmation.email}?`
            : `Are you sure you want to permanently delete ${confirmation.email} from the subscriber list?`
        }
        confirmLabel={confirmation.type === 'unsubscribe' ? 'Unsubscribe' : 'Delete'}
        variant="destructive"
        isLoading={isProcessing}
        processingText={confirmation.type === 'unsubscribe' ? 'Unsubscribing...' : 'Deleting...'}
      />
    </div>
  );
}
