import React from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Heart } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { projectId, publicAnonKey } from '../../utils/supabase/info';

interface SubscriptionFormProps {
  form: {
    email: string;
    name: string;
  };
  updateForm: (updates: any) => void;
  resetForm: () => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
}

export function SubscriptionForm({ form, updateForm, resetForm, loading, setLoading }: SubscriptionFormProps) {
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email) {
      toast.error('Email address is required');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/subscribe`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(form)
        }
      );

      const result = await response.json();

      if (response.ok) {
        toast.success(result.message || 'Successfully subscribed!');
        resetForm();
      } else {
        toast.error(result.error || 'Failed to subscribe');
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      toast.error('Failed to subscribe. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="text-center mb-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          Subscribe to Our Newsletter
        </h3>
        <p className="text-gray-600">
          Get the latest teachings, events, and ministry updates delivered to your inbox.
        </p>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-4">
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
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Full Name (Optional)
          </label>
          <Input
            type="text"
            value={form.name}
            onChange={(e) => updateForm({ name: e.target.value })}
            placeholder="Your full name"
          />
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 mb-2">What you'll receive:</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Weekly teaching summaries</li>
            <li>• Event announcements and invitations</li>
            <li>• Prayer requests and testimonies</li>
            <li>• Exclusive content and resources</li>
          </ul>
        </div>

        <Button 
          type="submit" 
          className="w-full bg-blue-600 hover:bg-blue-700" 
          disabled={loading}
        >
          {loading ? 'Subscribing...' : (
            <>
              <Heart className="w-4 h-4 mr-2" />
              Subscribe Now
            </>
          )}
        </Button>
      </form>
    </>
  );
}