import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Input } from './ui/input';
import { Bell, Mail, Heart } from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { toast } from 'sonner@2.0.3';

export function SubscriptionCard() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const handleSubscribe = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    if (!email.trim()) {
      toast.error('Please enter your email address');
      return;
    }

    if (!email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/subscribe`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email: email.trim(), name: name.trim() })
        }
      );

      const data = await response.json();

      if (response.ok) {
        toast.success(data.message || 'Successfully subscribed!');
        setEmail('');
        setName('');
        setShowForm(false);
      } else {
        toast.error(data.error || 'Failed to subscribe');
      }
    } catch (error) {
      console.error('Subscription error:', error);
      toast.error('Failed to subscribe. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="py-12 bg-gradient-to-r from-blue-50 to-indigo-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card className="max-w-4xl mx-auto border-0 shadow-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
          <CardContent className="p-8 md:p-12">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-6">
                <Bell className="w-8 h-8" />
              </div>
              
              <h2 className="text-2xl md:text-3xl font-bold mb-4">
                Stay Connected with Our Ministry
              </h2>
              
              <p className="text-lg md:text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
                Subscribe to receive the latest teachings, prayer updates, and ministry announcements directly to your inbox
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8">
                <div className="flex items-center gap-2 text-blue-100">
                  <Mail className="w-5 h-5" />
                  <span>Weekly Newsletters</span>
                </div>
                <div className="flex items-center gap-2 text-blue-100">
                  <Heart className="w-5 h-5" />
                  <span>Prayer Requests</span>
                </div>
                <div className="flex items-center gap-2 text-blue-100">
                  <Bell className="w-5 h-5" />
                  <span>Event Updates</span>
                </div>
              </div>
              
              {!showForm ? (
                <Button 
                  size="lg" 
                  variant="secondary"
                  className="bg-white text-blue-600 hover:bg-blue-50 px-8 py-3"
                  onClick={() => setShowForm(true)}
                >
                  Subscribe Now
                </Button>
              ) : (
                <form onSubmit={handleSubscribe} className="max-w-md mx-auto space-y-4">
                  <Input
                    type="text"
                    placeholder="Your name (optional)"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-white/90 text-gray-900 border-white/20"
                  />
                  <Input
                    type="email"
                    placeholder="Your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="bg-white/90 text-gray-900 border-white/20"
                  />
                  <div className="flex gap-3">
                    <Button 
                      type="submit"
                      size="lg" 
                      variant="secondary"
                      className="bg-white text-blue-600 hover:bg-blue-50 flex-1"
                      disabled={isLoading}
                    >
                      {isLoading ? 'Subscribing...' : 'Subscribe'}
                    </Button>
                    <Button 
                      type="button"
                      size="lg" 
                      variant="outline"
                      className="border-white text-white hover:bg-white/10"
                      onClick={() => setShowForm(false)}
                      disabled={isLoading}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}