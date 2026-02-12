import React from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Send } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { projectId, publicAnonKey } from '../../utils/supabase/info';

interface GeneralContactFormProps {
  form: {
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
  };
  updateForm: (updates: any) => void;
  resetForm: () => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
}

export function GeneralContactForm({ form, updateForm, resetForm, loading, setLoading }: GeneralContactFormProps) {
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
          body: JSON.stringify({ ...form, type: 'general' })
        }
      );

      const result = await response.json();

      if (response.ok) {
        toast.success(result.message || 'Message sent successfully!');
        resetForm();
      } else {
        toast.error(result.error || 'Failed to send message');
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      toast.error('Failed to send message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
            className="touch-target"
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
            className="touch-target"
          />
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Phone Number
          </label>
          <Input
            type="tel"
            value={form.phone}
            onChange={(e) => updateForm({ phone: e.target.value })}
            placeholder="+254 712 345 678"
            className="touch-target"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Subject
          </label>
          <Select value={form.subject} onValueChange={(value) => updateForm({ subject: value })}>
            <SelectTrigger className="touch-target">
              <SelectValue placeholder="Select subject" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="general enquiry">General Enquiry</SelectItem>
              <SelectItem value="prayer request">Prayer Request</SelectItem>
              <SelectItem value="counseling">Counseling</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Message *
        </label>
        <Textarea
          required
          rows={6}
          value={form.message}
          onChange={(e) => updateForm({ message: e.target.value })}
          placeholder="Tell us how we can help you..."
          className="touch-target min-h-[120px]"
        />
      </div>

      <Button 
        type="submit" 
        className="w-full touch-target" 
        disabled={loading}
      >
        {loading ? 'Sending...' : (
          <>
            <Send className="w-4 h-4 mr-2" />
            Send Message
          </>
        )}
      </Button>
    </form>
  );
}