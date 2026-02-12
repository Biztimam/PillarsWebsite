import React, { useState, useEffect } from 'react';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { projectId } from '../utils/supabase/info';

export function UnsubscribePage() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'already_unsubscribed'>('loading');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    const unsubscribe = async () => {
      // Get token from URL query parameters
      const urlParams = new URLSearchParams(window.location.search);
      const token = urlParams.get('token');

      if (!token) {
        setStatus('error');
        setMessage('Invalid unsubscribe link. No token provided.');
        return;
      }

      try {
        // Decode token to get email (for display purposes)
        try {
          const decodedData = JSON.parse(atob(token));
          setEmail(decodedData.email || '');
        } catch (e) {
          // If decoding fails, continue anyway
        }

        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/unsubscribe?token=${encodeURIComponent(token)}`
        );

        const data = await response.json();

        if (response.ok && data.success) {
          if (data.alreadyUnsubscribed) {
            setStatus('already_unsubscribed');
            setMessage(data.message || 'You are already unsubscribed.');
          } else {
            setStatus('success');
            setMessage(data.message || 'You have been successfully unsubscribed.');
          }
        } else {
          setStatus('error');
          setMessage(data.error || 'Failed to unsubscribe. Please try again or contact us.');
        }
      } catch (error) {
        console.error('Error unsubscribing:', error);
        setStatus('error');
        setMessage('An error occurred. Please try again later or contact us directly.');
      }
    };

    unsubscribe();
  }, [projectId]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
        {status === 'loading' && (
          <div className="text-center">
            <Loader2 className="w-16 h-16 text-blue-600 animate-spin mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Processing...</h2>
            <p className="text-gray-600">Please wait while we unsubscribe you from our mailing list.</p>
          </div>
        )}

        {status === 'success' && (
          <div className="text-center">
            <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Unsubscribed Successfully</h2>
            <p className="text-gray-600 mb-6">{message}</p>
            {email && (
              <p className="text-sm text-gray-500 mb-6">
                {email} has been removed from our mailing list.
              </p>
            )}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-gray-700">
                You will no longer receive email notifications from Pillars Ministry. 
                We're sorry to see you go!
              </p>
            </div>
            <div className="space-y-3">
              <a
                href="/"
                className="block w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Return to Homepage
              </a>
              <p className="text-xs text-gray-500">
                Changed your mind? You can always resubscribe from our homepage.
              </p>
            </div>
          </div>
        )}

        {status === 'already_unsubscribed' && (
          <div className="text-center">
            <CheckCircle2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Already Unsubscribed</h2>
            <p className="text-gray-600 mb-6">{message}</p>
            {email && (
              <p className="text-sm text-gray-500 mb-6">
                {email} is not currently subscribed to our mailing list.
              </p>
            )}
            <div className="space-y-3">
              <a
                href="/"
                className="block w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Return to Homepage
              </a>
              <p className="text-xs text-gray-500">
                Want to resubscribe? Visit our homepage to sign up again.
              </p>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="text-center">
            <XCircle className="w-16 h-16 text-red-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Unsubscribe Failed</h2>
            <p className="text-gray-600 mb-6">{message}</p>
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-gray-700 mb-2">
                If this problem persists, please contact us directly:
              </p>
              <a
                href="mailto:noreply@pillarsministry.co.ke"
                className="text-blue-600 hover:underline text-sm"
              >
                noreply@pillarsministry.co.ke
              </a>
            </div>
            <div className="space-y-3">
              <button
                onClick={() => window.location.reload()}
                className="block w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Try Again
              </button>
              <a
                href="/"
                className="block w-full px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Return to Homepage
              </a>
            </div>
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-gray-200 text-center">
          <p className="text-sm text-gray-500">
            © {new Date().getFullYear()} Pillars Ministry. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}