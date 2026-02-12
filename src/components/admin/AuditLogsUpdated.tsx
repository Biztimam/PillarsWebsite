import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { CustomPagination } from '../ui/custom-pagination';
import { 
  Calendar,
  User,
  Activity,
  Filter,
  Download,
  Loader2,
  AlertCircle,
  Search,
  Trash2,
  FileDown,
  Clock,
  RefreshCw
} from 'lucide-react';
import { useAdminAuth } from '../../utils/adminAuth';
import { projectId } from '../../utils/supabase/info';
import { toast } from 'sonner@2.0.3';
import { ConfirmationModal } from '../ui/confirmation-modal';

interface AuditLog {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  timestamp: string;
  details?: any;
  ipAddress?: string;
}

interface Admin {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AuditLogsProps {
  onBack?: () => void;
}

export function AuditLogs({ onBack }: AuditLogsProps) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [adminFilter, setAdminFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState<'all' | '24h' | '7d' | '30d'>('all');
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [selectedLogs, setSelectedLogs] = useState<Set<string>>(new Set());
  const [availableAdmins, setAvailableAdmins] = useState<Admin[]>([]);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Confirmation Modal State
  const [confirmation, setConfirmation] = useState<{
    isOpen: boolean;
    type: 'single' | 'batch' | null;
    logId?: string;
  }>({
    isOpen: false,
    type: null
  });
  const [isProcessing, setIsProcessing] = useState(false);

  const { getAccessToken, hasRole } = useAdminAuth();

  useEffect(() => {
    loadAuditLogs();
    loadAdmins();
    
    // Set up real-time updates every 30 seconds
    const interval = setInterval(() => {
      loadAuditLogs();
      setLastUpdate(new Date());
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    filterLogs();
  }, [logs, searchTerm, actionFilter, adminFilter, dateFilter]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, actionFilter, adminFilter, dateFilter]);

  const loadAdmins = async () => {
    try {
      const token = await getAccessToken();
      if (!token) return;

      // Fetch from admins table to get ALL current admins
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/list`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAvailableAdmins(data.admins || []);
      }
    } catch (error) {
      console.error('Error loading admins:', error);
    }
  };

  const loadAuditLogs = async () => {
    try {
      setLoading(true);
      const token = await getAccessToken();
      
      if (!token) {
        setError('Authentication required');
        return;
      }

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/audit-logs?limit=500`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setLogs(data.logs);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to load audit logs');
      }
    } catch (error) {
      console.error('Error loading audit logs:', error);
      setError('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  const filterLogs = () => {
    let filtered = logs;

    // Date filter
    if (dateFilter !== 'all') {
      const now = new Date();
      let cutoffDate: Date;
      
      switch (dateFilter) {
        case '24h':
          cutoffDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case '7d':
          cutoffDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case '30d':
          cutoffDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
        default:
          cutoffDate = new Date(0);
      }
      
      filtered = filtered.filter(log => new Date(log.timestamp) >= cutoffDate);
    }

    // Search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(log => 
        log.adminEmail.toLowerCase().includes(searchLower) ||
        log.action.toLowerCase().includes(searchLower) ||
        log.targetType.toLowerCase().includes(searchLower) ||
        log.targetId.toLowerCase().includes(searchLower)
      );
    }

    // Action filter
    if (actionFilter !== 'all') {
      filtered = filtered.filter(log => log.action === actionFilter);
    }

    // Admin filter
    if (adminFilter !== 'all') {
      filtered = filtered.filter(log => log.adminEmail === adminFilter);
    }

    setFilteredLogs(filtered);
  };

  const getActionColor = (action: string) => {
    const colors: { [key: string]: string } = {
      'admin_login': 'bg-green-100 text-green-800',
      'create_admin': 'bg-blue-100 text-blue-800',
      'delete_admin': 'bg-red-100 text-red-800',
      'create_teaching': 'bg-purple-100 text-purple-800',
      'update_teaching': 'bg-yellow-100 text-yellow-800',
      'delete_teaching': 'bg-red-100 text-red-800',
      'create_blog': 'bg-indigo-100 text-indigo-800',
      'update_blog': 'bg-yellow-100 text-yellow-800',
      'delete_blog': 'bg-red-100 text-red-800',
      'update_themes': 'bg-orange-100 text-orange-800',
    };
    return colors[action] || 'bg-gray-100 text-gray-800';
  };

  const formatAction = (action: string) => {
    return action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  const getTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffMs = now.getTime() - time.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const initiateDeleteLog = (logId: string) => {
    if (!hasRole('super_admin')) {
      toast.error('Only super admins can delete audit logs');
      return;
    }
    setConfirmation({
      isOpen: true,
      type: 'single',
      logId
    });
  };

  const performDeleteLog = async () => {
    const logId = confirmation.logId;
    if (!logId) return;

    setIsProcessing(true);

    try {
      const token = await getAccessToken();
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/audit-logs/${logId}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        toast.success('Audit log deleted successfully');
        setLogs(logs.filter(log => log.id !== logId));
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || 'Failed to delete audit log');
      }
    } catch (error) {
      console.error('Error deleting audit log:', error);
      toast.error('Failed to delete audit log');
    } finally {
      setIsProcessing(false);
      setConfirmation({ isOpen: false, type: null });
    }
  };

  const initiateDeleteSelected = () => {
    if (!hasRole('super_admin')) {
      toast.error('Only super admins can delete audit logs');
      return;
    }

    if (selectedLogs.size === 0) {
      toast.error('Please select logs to delete');
      return;
    }

    setConfirmation({
      isOpen: true,
      type: 'batch'
    });
  };

  const performDeleteSelected = async () => {
    setIsProcessing(true);
    try {
      const token = await getAccessToken();
      const deletePromises = Array.from(selectedLogs).map(logId =>
        fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/audit-logs/${logId}`,
          {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        )
      );

      await Promise.all(deletePromises);
      toast.success(`${selectedLogs.size} audit log(s) deleted successfully`);
      setLogs(logs.filter(log => !selectedLogs.has(log.id)));
      setSelectedLogs(new Set());
    } catch (error) {
      console.error('Error deleting audit logs:', error);
      toast.error('Failed to delete some audit logs');
    } finally {
      setIsProcessing(false);
      setConfirmation({ isOpen: false, type: null });
    }
  };

  const handleConfirmAction = () => {
    if (confirmation.type === 'single') {
      performDeleteLog();
    } else if (confirmation.type === 'batch') {
      performDeleteSelected();
    }
  };

  const handleExportCSV = () => {
    try {
      const csvHeaders = ['Timestamp', 'Admin Email', 'Action', 'Target Type', 'Target ID', 'IP Address'];
      const csvRows = filteredLogs.map(log => [
        formatTimestamp(log.timestamp),
        log.adminEmail,
        formatAction(log.action),
        log.targetType,
        log.targetId,
        log.ipAddress || 'N/A'
      ]);

      const csvContent = [
        csvHeaders.join(','),
        ...csvRows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      
      link.setAttribute('href', url);
      link.setAttribute('download', `audit-logs-${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('Audit logs exported successfully');
    } catch (error) {
      console.error('Error exporting CSV:', error);
      toast.error('Failed to export audit logs');
    }
  };

  const handleSelectLog = (logId: string) => {
    const newSelected = new Set(selectedLogs);
    if (newSelected.has(logId)) {
      newSelected.delete(logId);
    } else {
      newSelected.add(logId);
    }
    setSelectedLogs(newSelected);
  };

  const handleSelectAll = () => {
    const currentPageLogs = paginatedLogs.map(log => log.id);
    const allCurrentSelected = currentPageLogs.every(id => selectedLogs.has(id));
    
    const newSelected = new Set(selectedLogs);
    if (allCurrentSelected) {
      currentPageLogs.forEach(id => newSelected.delete(id));
    } else {
      currentPageLogs.forEach(id => newSelected.add(id));
    }
    setSelectedLogs(newSelected);
  };

  // Pagination calculations
  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedLogs = filteredLogs.slice(startIndex, endIndex);

  const uniqueActions = [...new Set(logs.map(log => log.action))];

  // Check if user has permission to view audit logs
  if (!hasRole('editor')) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Access Restricted</h3>
            <p className="text-gray-600">You need editor or higher privileges to view audit logs.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Audit Logs</h2>
          <p className="text-gray-600">View system activity and administrative actions</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Clock className="w-4 h-4" />
            Last updated: {lastUpdate.toLocaleTimeString()}
          </div>
          {onBack && (
            <Button variant="outline" onClick={onBack}>
              Back to Dashboard
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search logs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Time Period</label>
              <Select value={dateFilter} onValueChange={(value: any) => setDateFilter(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="24h">Last 24 Hours</SelectItem>
                  <SelectItem value="7d">Last 7 Days</SelectItem>
                  <SelectItem value="30d">Last 30 Days</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Action</label>
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  {uniqueActions.map(action => (
                    <SelectItem key={action} value={action}>
                      {formatAction(action)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Administrator</label>
              <Select value={adminFilter} onValueChange={setAdminFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Admins</SelectItem>
                  {availableAdmins.map(admin => (
                    <SelectItem key={admin.id} value={admin.email}>
                      {admin.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="flex items-center justify-between mt-4 pt-4 border-t">
            <div className="text-sm text-gray-600">
              Showing {filteredLogs.length} of {logs.length} logs
              {selectedLogs.size > 0 && ` (${selectedLogs.size} selected)`}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={loadAuditLogs}
                disabled={loading}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportCSV}>
                <FileDown className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
              {hasRole('super_admin') && selectedLogs.size > 0 && (
                <Button variant="destructive" size="sm" onClick={initiateDeleteSelected}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Selected ({selectedLogs.size})
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          Loading audit logs...
        </div>
      ) : filteredLogs.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12 text-gray-500">
            No audit logs found matching your criteria
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center">
                  <Activity className="w-5 h-5 mr-2 text-gray-500" />
                  Audit Logs ({filteredLogs.length})
                </CardTitle>
                {hasRole('super_admin') && paginatedLogs.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleSelectAll}
                  >
                    {paginatedLogs.every(log => selectedLogs.has(log.id)) ? 'Deselect All' : 'Select All'}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {paginatedLogs.map((log) => (
                  <div
                    key={log.id}
                    className={`border rounded-lg p-4 transition-colors ${
                      selectedLogs.has(log.id) ? 'bg-blue-50 border-blue-300' : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      {hasRole('super_admin') && (
                        <input
                          type="checkbox"
                          checked={selectedLogs.has(log.id)}
                          onChange={() => handleSelectLog(log.id)}
                          className="mt-1"
                        />
                      )}
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2 flex-wrap">
                          <Badge className={getActionColor(log.action)}>
                            {formatAction(log.action)}
                          </Badge>
                          <div className="flex items-center text-sm text-gray-600">
                            <User className="w-4 h-4 mr-1" />
                            {log.adminEmail}
                          </div>
                          <div className="flex items-center text-sm text-gray-600">
                            <Calendar className="w-4 h-4 mr-1" />
                            {getTimeAgo(log.timestamp)}
                          </div>
                        </div>
                        
                        <div className="text-sm text-gray-700">
                          <span className="font-medium">Target:</span> {log.targetType}:{log.targetId}
                        </div>
                        
                        {log.details && (
                          <div className="mt-2 text-xs text-gray-600">
                            <pre className="bg-gray-100 rounded p-2 overflow-x-auto">
                              {JSON.stringify(log.details, null, 2)}
                            </pre>
                          </div>
                        )}
                        
                        {log.ipAddress && (
                          <div className="text-xs text-gray-500 mt-1">
                            IP: {log.ipAddress}
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {hasRole('super_admin') && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => initiateDeleteLog(log.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                        <Activity className="w-5 h-5 text-gray-400" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Custom Pagination */}
              <CustomPagination
                currentPage={currentPage}
                totalItems={filteredLogs.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={setItemsPerPage}
                pageSizeOptions={[10, 20, 50, 100]}
              />
            </CardContent>
          </Card>
        </>
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmation.isOpen}
        onClose={() => setConfirmation({ isOpen: false, type: null })}
        onConfirm={handleConfirmAction}
        title={confirmation.type === 'batch' ? 'Delete Selected Logs' : 'Delete Audit Log'}
        message={
          confirmation.type === 'batch' 
            ? `Are you sure you want to delete ${selectedLogs.size} audit log(s)? This action cannot be undone.`
            : 'Are you sure you want to delete this audit log? This action cannot be undone.'
        }
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isProcessing}
        processingText="Deleting..."
      />
    </div>
  );
}
