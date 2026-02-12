import React from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Calendar } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { projectId, publicAnonKey } from '../../utils/supabase/info';

interface CounselingFormProps {
  form: {
    name: string;
    email: string;
    phone: string;
    counselingType: string;
    preferredTime: string;
    message: string;
  };
  updateForm: (updates: any) => void;
  resetForm: () => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
}

export function CounselingForm({ form, updateForm, resetForm, loading, setLoading }: CounselingFormProps) {
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.counselingType) {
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
          body: JSON.stringify({ ...form, type: 'counseling' })
        }
      );

      const result = await response.json();

      if (response.ok) {
        toast.success(result.message || 'Counseling request submitted successfully!');
        resetForm();
      } else {
        toast.error(result.error || 'Failed to submit counseling request');
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      toast.error('Failed to submit counseling request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="text-center mb-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          Request Counseling Session
        </h3>
        <p className="text-gray-600">
          Schedule a confidential counseling session with one of our pastors.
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
              Counseling Type *
            </label>
            <Select value={form.counselingType} onValueChange={(value) => updateForm({ counselingType: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Select counseling type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="marriage">Marriage Counseling</SelectItem>
                <SelectItem value="family">Family Issues</SelectItem>
                <SelectItem value="personal">Personal Guidance</SelectItem>
                <SelectItem value="spiritual">Spiritual Direction</SelectItem>
                <SelectItem value="grief">Grief Support</SelectItem>
                <SelectItem value="addiction">Addiction Recovery</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Preferred Time
          </label>
          <Select value={form.preferredTime} onValueChange={(value) => updateForm({ preferredTime: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Select preferred time" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="morning">Morning (9AM - 12PM)</SelectItem>
              <SelectItem value="afternoon">Afternoon (1PM - 4PM)</SelectItem>
              <SelectItem value="evening">Evening (5PM - 7PM)</SelectItem>
              <SelectItem value="weekend">Weekend</SelectItem>
              <SelectItem value="flexible">Flexible</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Additional Information
          </label>
          <Textarea
            rows={4}
            value={form.message}
            onChange={(e) => updateForm({ message: e.target.value })}
            placeholder="Please share any additional information that would help us prepare for your session..."
          />
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 mb-2">What to expect:</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Confidential one-on-one session</li>
            <li>• Biblical guidance and practical advice</li>
            <li>• Follow-up sessions if needed</li>
            <li>• Prayer and spiritual support</li>
          </ul>
        </div>

        <Button 
          type="submit" 
          className="w-full bg-purple-600 hover:bg-purple-700" 
          disabled={loading}
        >
          {loading ? 'Submitting...' : (
            <>
              <Calendar className="w-4 h-4 mr-2" />
              Request Counseling Session
            </>
          )}
        </Button>
      </form>
    </>
  );
}