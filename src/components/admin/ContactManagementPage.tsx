import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Checkbox } from '../ui/checkbox';
import { 
  Mail, 
  Phone, 
  Calendar, 
  MessageSquare, 
  Trash2, 
  CheckCircle,
  XCircle,
  Filter,
  Search,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  RefreshCw
} from 'lucide-react';
import { Input } from '../ui/input';
import { toast } from 'sonner@2.0.3';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { useAdminAuth } from '../../utils/adminAuth';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

interface Contact {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  type: string;
  timestamp: string;
  status: string;
  attended: boolean;
  attendedBy?: string;
  attendedAt?: string;
}

interface PaginationData {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface ContactManagementPageProps {
  onBack?: () => void;
}

export function ContactManagementPage({ onBack }: ContactManagementPageProps = {}) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'attended' | 'unattended'>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterSubject, setFilterSubject] = useState<string>('all');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [contactToDelete, setContactToDelete] = useState<Contact | null>(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [allContacts, setAllContacts] = useState<Contact[]>([]);

  const { getAccessToken } = useAdminAuth();

  useEffect(() => {
    fetchContacts();
  }, []);

  useEffect(() => {
    applyFiltersAndPagination();
  }, [allContacts, searchQuery, filterStatus, filterType, filterSubject, currentPage, itemsPerPage]);

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const accessToken = await getAccessToken();
      
      if (!accessToken) {
        toast.error('Admin authentication required');
        setLoading(false);
        return;
      }

      const url = `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/contacts`;

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'apikey': publicAnonKey,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAllContacts(data);
        setTotalItems(data.length);
      } else {
        toast.error('Failed to fetch contacts');
      }
    } catch (error) {
      console.error('Error fetching contacts:', error);
      toast.error('Failed to fetch contacts');
    } finally {
      setLoading(false);
    }
  };

  const applyFiltersAndPagination = () => {
    let filtered = [...allContacts];

    // Filter by attended status
    if (filterStatus === 'attended') {
      filtered = filtered.filter(c => c.attended);
    } else if (filterStatus === 'unattended') {
      filtered = filtered.filter(c => !c.attended);
    }

    // Filter by type
    if (filterType !== 'all') {
      filtered = filtered.filter(c => c.type === filterType);
    }

    // Filter by subject
    if (filterSubject !== 'all') {
      filtered = filtered.filter(c => c.subject === filterSubject);
    }

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(c =>
        c.name.toLowerCase().includes(query) ||
        c.email.toLowerCase().includes(query) ||
        c.subject.toLowerCase().includes(query) ||
        c.message.toLowerCase().includes(query)
      );
    }

    // Update total items after filtering
    setTotalItems(filtered.length);

    // Apply pagination
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedContacts = filtered.slice(startIndex, endIndex);

    setContacts(paginatedContacts);
  };

  const toggleAttendedStatus = async (contact: Contact) => {
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        toast.error('Admin authentication required');
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/contacts/${contact.id}`,
        {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'apikey': publicAnonKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ attended: !contact.attended }),
        }
      );

      if (response.ok) {
        const { contact: updatedContact } = await response.json();
        setAllContacts(allContacts.map(c => c.id === contact.id ? updatedContact : c));
        toast.success(updatedContact.attended ? 'Contact marked as attended' : 'Contact marked as unattended');
      } else {
        toast.error('Failed to update contact status');
      }
    } catch (error) {
      console.error('Error updating contact status:', error);
      toast.error('Failed to update contact status');
    }
  };

  const handleDelete = async (contact: Contact) => {
    if (!contact.attended) {
      toast.error('Only attended contacts can be deleted');
      return;
    }

    setContactToDelete(contact);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!contactToDelete) return;

    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        toast.error('Admin authentication required');
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/contacts/${contactToDelete.id}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'apikey': publicAnonKey,
          },
        }
      );

      if (response.ok) {
        setAllContacts(allContacts.filter(c => c.id !== contactToDelete.id));
        toast.success('Contact deleted successfully');
        setDeleteDialogOpen(false);
        setContactToDelete(null);
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to delete contact');
      }
    } catch (error) {
      console.error('Error deleting contact:', error);
      toast.error('Failed to delete contact');
    }
  };

  const getSubjectColor = (subject: string) => {
    const subjectLower = subject.toLowerCase();
    switch (subjectLower) {
      case 'prayer request':
        return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'counseling':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'general enquiry':
        return 'bg-gray-100 text-gray-700 border-gray-200';
      case 'other':
        return 'bg-orange-100 text-orange-700 border-orange-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const contactTypes = [
    { value: 'all', label: 'All Types' },
    { value: 'prayer', label: 'Prayer' },
    { value: 'counseling', label: 'Counseling' },
    { value: 'general', label: 'General' },
  ];

  const contactSubjects = [
    { value: 'all', label: 'All Subjects' },
    { value: 'general enquiry', label: 'General Enquiry' },
    { value: 'prayer request', label: 'Prayer Request' },
    { value: 'counseling', label: 'Counseling' },
    { value: 'other', label: 'Other' },
  ];

  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const hasNextPage = currentPage < totalPages;
  const hasPreviousPage = currentPage > 1;

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const handleItemsPerPageChange = (value: string) => {
    setItemsPerPage(parseInt(value));
    setCurrentPage(1); // Reset to first page when changing items per page
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header removed to prevent title duplication */}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-md">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Contacts</p>
                <p className="text-2xl font-bold text-gray-900">{allContacts.length}</p>
              </div>
              <MessageSquare className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Unattended</p>
                <p className="text-2xl font-bold text-orange-600">
                  {allContacts.filter(c => !c.attended).length}
                </p>
              </div>
              <XCircle className="w-8 h-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Attended</p>
                <p className="text-2xl font-bold text-green-600">
                  {allContacts.filter(c => c.attended).length}
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Filtered Results</p>
                <p className="text-2xl font-bold text-blue-600">
                  {totalItems}
                </p>
              </div>
              <Filter className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="border-0 shadow-md">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="text-lg">Filter & Search</CardTitle>
          <Button onClick={fetchContacts} variant="outline" size="sm" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                type="text"
                placeholder="Search by name, email, subject, or message..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1); // Reset to first page on search
                }}
                className="pl-10"
              />
            </div>

            {/* Status Filter */}
            <div className="flex gap-2">
              <Button
                variant={filterStatus === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setFilterStatus('all');
                  setCurrentPage(1);
                }}
                className="flex-1"
              >
                All
              </Button>
              <Button
                variant={filterStatus === 'unattended' ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setFilterStatus('unattended');
                  setCurrentPage(1);
                }}
                className="flex-1"
              >
                Unattended
              </Button>
              <Button
                variant={filterStatus === 'attended' ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setFilterStatus('attended');
                  setCurrentPage(1);
                }}
                className="flex-1"
              >
                Attended
              </Button>
            </div>

            {/* Type Filter removed as requested */}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            {/* Subject Filter */}
            <select
              value={filterSubject}
              onChange={(e) => {
                setFilterSubject(e.target.value);
                setCurrentPage(1);
              }}
              className="border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {contactSubjects.map(subject => (
                <option key={subject.value} value={subject.value}>
                  {subject.label}
                </option>
              ))}
            </select>

            {/* Items per page */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Items per page:</span>
              <Select value={itemsPerPage.toString()} onValueChange={handleItemsPerPageChange}>
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pagination Info */}
      <div className="flex items-center justify-between px-2">
        <p className="text-sm text-gray-600">
          Showing {contacts.length > 0 ? ((currentPage - 1) * itemsPerPage) + 1 : 0} to{' '}
          {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} contacts
        </p>
        <p className="text-sm text-gray-600">
          Page {currentPage} of {totalPages || 1}
        </p>
      </div>

      {/* Contacts List */}
      <div className="space-y-4">
        {contacts.length === 0 ? (
          <Card className="border-0 shadow-md">
            <CardContent className="py-12 text-center">
              <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No contacts found matching your filters</p>
              <Button 
                variant="outline" 
                className="mt-4"
                onClick={() => {
                  setSearchQuery('');
                  setFilterStatus('all');
                  setFilterType('all');
                  setFilterSubject('all');
                  setCurrentPage(1);
                }}
              >
                Clear Filters
              </Button>
            </CardContent>
          </Card>
        ) : (
          contacts.map(contact => (
            <Card 
              key={contact.id} 
              className={`border-0 shadow-md transition-all hover:shadow-lg ${
                contact.attended ? 'bg-green-50' : 'bg-white'
              }`}
            >
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  {/* Checkbox */}
                  <div className="pt-1">
                    <Checkbox
                      checked={contact.attended}
                      onCheckedChange={() => toggleAttendedStatus(contact)}
                      id={`attended-${contact.id}`}
                    />
                  </div>

                  {/* Contact Details */}
                  <div className="flex-1 space-y-3">
                    {/* Header */}
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-gray-900 text-lg">{contact.name}</h3>
                        <div className="flex items-center gap-4 mt-1 text-sm text-gray-600 flex-wrap">
                          <div className="flex items-center">
                            <Mail className="w-4 h-4 mr-1" />
                            {contact.email}
                          </div>
                          {contact.phone && (
                            <div className="flex items-center">
                              <Phone className="w-4 h-4 mr-1" />
                              {contact.phone}
                            </div>
                          )}
                          <div className="flex items-center">
                            <Calendar className="w-4 h-4 mr-1" />
                            {new Date(contact.timestamp).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getSubjectColor(contact.subject)}>
                          {contact.subject}
                        </Badge>
                        {contact.attended && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(contact)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Subject removed as it is already in the header */}

                    {/* Message */}
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <p className="text-gray-700 whitespace-pre-wrap">{contact.message}</p>
                    </div>

                    {/* Attended Info */}
                    {contact.attended && contact.attendedBy && (
                      <div className="flex items-center text-xs text-gray-500 bg-green-100 px-3 py-2 rounded-md">
                        <CheckCircle className="w-3 h-3 mr-1 text-green-600" />
                        Attended by {contact.attendedBy} on{' '}
                        {contact.attendedAt && new Date(contact.attendedAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <Card className="border-0 shadow-md">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(1)}
                  disabled={!hasPreviousPage}
                >
                  <ChevronsLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={!hasPreviousPage}
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </Button>
              </div>

              <div className="flex items-center gap-2">
                {/* Page numbers */}
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <Button
                      key={pageNum}
                      variant={currentPage === pageNum ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => goToPage(pageNum)}
                      className="w-10"
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={!hasNextPage}
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(totalPages)}
                  disabled={!hasNextPage}
                >
                  <ChevronsRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Contact</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this contact from {contactToDelete?.name}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}