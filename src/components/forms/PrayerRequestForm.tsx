import React from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { HelpCircle } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { projectId, publicAnonKey } from '../../utils/supabase/info';

interface PrayerRequestFormProps {
  form: {
    name: string;
    email: string;
    phone: string;
    requestType: string;
    message: string;
    urgent: boolean;
  };
  updateForm: (updates: any) => void;
  resetForm: () => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
}

export function PrayerRequestForm({ form, updateForm, resetForm, loading, setLoading }: PrayerRequestFormProps) {
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/contact`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ ...form, type: 'prayer' })
        }
      );

      const result = await response.json();

      if (response.ok) {
        toast.success(result.message || 'Prayer request submitted successfully!');
        resetForm();
      } else {
        toast.error(result.error || 'Failed to submit prayer request');
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      toast.error('Failed to submit prayer request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="text-center mb-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          Prayer Request
        </h3>
        <p className="text-gray-600">
          Submit your prayer request and our prayer team will intercede for you.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Full Name *
            </label>
            <Input
              type="text"
              required
              value={form.name}
              onChange={(e) => updateForm({ name: e.target.value })}
              placeholder="Your full name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address *
            </label>
            <Input
              type="email"
              required
              value={form.email}
              onChange={(e) => updateForm({ email: e.target.value })}
              placeholder="your.email@example.com"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Phone Number
            </label>
            <Input
              type="tel"
              value={form.phone}
              onChange={(e) => updateForm({ phone: e.target.value })}
              placeholder="+254 712 345 678"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Request Type
            </label>
            <Select value={form.requestType} onValueChange={(value) => updateForm({ requestType: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="healing">Healing</SelectItem>
                <SelectItem value="guidance">Guidance</SelectItem>
                <SelectItem value="family">Family</SelectItem>
                <SelectItem value="financial">Financial</SelectItem>
                <SelectItem value="spiritual">Spiritual Growth</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Prayer Request *
          </label>
          <Textarea
            required
            rows={6}
            value={form.message}
            onChange={(e) => updateForm({ message: e.target.value })}
            placeholder="Share your prayer request..."
          />
        </div>

        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            id="urgent"
            checked={form.urgent}
            onChange={(e) => updateForm({ urgent: e.target.checked })}
            className="rounded"
          />
          <label htmlFor="urgent" className="text-sm text-gray-700">
            This is an urgent prayer request
          </label>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-sm text-green-800">
            <strong>Privacy:</strong> All prayer requests are kept confidential and shared only with our prayer team.
          </p>
        </div>

        <Button 
          type="submit" 
          className="w-full bg-green-600 hover:bg-green-700" 
          disabled={loading}
        >
          {loading ? 'Submitting...' : (
            <>
              <HelpCircle className="w-4 h-4 mr-2" />
              Submit Prayer Request
            </>
          )}
        </Button>
      </form>
    </>
  );
}