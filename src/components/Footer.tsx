import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Separator } from './ui/separator';
import { Mail, Phone, MapPin, Facebook, Youtube, Instagram, Twitter, Heart } from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { toast } from 'sonner@2.0.3';

interface FooterProps {
  onNavigate: (section: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    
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
          body: JSON.stringify({ email: email.trim() })
        }
      );

      const data = await response.json();

      if (response.ok) {
        toast.success(data.message || 'Successfully subscribed!');
        setEmail('');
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
    <footer className="bg-gray-900 text-white" role="contentinfo">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-8">
          {/* Ministry Info */}
          <div className="space-y-4">
            <div className="flex items-center">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-600 rounded-lg flex items-center justify-center mr-3">
                <span className="text-white font-bold text-base sm:text-lg">P</span>
              </div>
              <span className="text-lg sm:text-xl font-bold">Pillars Ministry</span>
            </div>
            <p className="text-sm sm:text-base text-gray-400 leading-relaxed">
              Building lives on solid foundations through biblical teaching, prayer, and community fellowship.
            </p>
            <div className="space-y-2">
              <div className="flex items-start text-sm sm:text-base text-gray-400">
                <Phone className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                <span>+254 712 345 678</span>
              </div>
              <div className="flex items-start text-sm sm:text-base text-gray-400">
                <Mail className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                <span className="break-all">info@pillarsministry.org</span>
              </div>
              <div className="flex items-start text-sm sm:text-base text-gray-400">
                <MapPin className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                <span>123 Faith Avenue, Nairobi</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="text-base sm:text-lg font-semibold">Quick Links</h3>
            <nav className="space-y-3" aria-label="Footer navigation">
              {[
                { id: 'home', label: 'Home' },
                { id: 'teachings', label: 'Teachings' },
                { id: 'blog', label: 'Blog' },
                { id: 'faq', label: 'FAQ' },
                { id: 'contact', label: 'Contact' }
              ].map((link) => (
                <button
                  key={link.id}
                  onClick={() => onNavigate(link.id)}
                  className="block text-sm sm:text-base text-gray-400 hover:text-white transition-colors text-left touch-target"
                >
                  {link.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Ministry Areas */}
          <div className="space-y-4">
            <h3 className="text-base sm:text-lg font-semibold">Ministry Areas</h3>
            <div className="space-y-3 text-sm sm:text-base text-gray-400">
              <div>Sunday Services</div>
              <div>Bible Study</div>
              <div>Prayer Ministry</div>
              <div>Youth Ministry</div>
              <div>Women's Ministry</div>
              <div>Community Outreach</div>
              <div>Missions</div>
            </div>
          </div>

          {/* Newsletter */}
          <div className="space-y-4">
            <h3 className="text-base sm:text-lg font-semibold">Stay Connected</h3>
            <p className="text-sm sm:text-base text-gray-400">
              Subscribe to receive our latest teachings and ministry updates.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-3">
              <Input
                type="email"
                placeholder="Your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-gray-800 border-gray-700 text-white touch-target"
                required
                aria-label="Email address for newsletter"
              />
              <Button 
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 touch-target"
                disabled={isLoading}
              >
                <Heart className="w-4 h-4 mr-2" />
                {isLoading ? 'Subscribing...' : 'Subscribe'}
              </Button>
            </form>
            
            {/* Social Media */}
            <div className="flex space-x-3 sm:space-x-4 pt-4" role="group" aria-label="Social media links">
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-white p-2 touch-target"
                onClick={() => window.open('#', '_blank')}
                aria-label="Visit our Facebook page"
              >
                <Facebook className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-white p-2 touch-target"
                onClick={() => window.open('#', '_blank')}
                aria-label="Visit our YouTube channel"
              >
                <Youtube className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-white p-2 touch-target"
                onClick={() => window.open('#', '_blank')}
                aria-label="Follow us on Instagram"
              >
                <Instagram className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-white p-2 touch-target"
                onClick={() => window.open('#', '_blank')}
                aria-label="Follow us on Twitter"
              >
                <Twitter className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>

        <Separator className="my-6 sm:my-8 bg-gray-800" />

        {/* Bottom Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="text-gray-400 text-xs sm:text-sm text-center sm:text-left">
            © 2024 Pillars Ministry. All rights reserved.
          </div>
          <div className="flex flex-wrap justify-center sm:justify-end gap-4 sm:gap-6">
            <button className="text-gray-400 hover:text-white text-xs sm:text-sm transition-colors touch-target">
              Privacy Policy
            </button>
            <button className="text-gray-400 hover:text-white text-xs sm:text-sm transition-colors touch-target">
              Terms of Service
            </button>
            <button className="text-gray-400 hover:text-white text-xs sm:text-sm transition-colors touch-target">
              Cookie Policy
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}