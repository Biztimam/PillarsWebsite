import React, { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Alert, AlertDescription } from '../ui/alert';
import { Shield, User, Mail, Loader2, CheckCircle } from 'lucide-react';
import { projectId, publicAnonKey } from '../../utils/supabase/info';

interface SuperAdminSetupProps {
  onComplete: () => void;
}

export function SuperAdminSetup({ onComplete }: SuperAdminSetupProps) {
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [checkingAdmins, setCheckingAdmins] = useState(true);
  const [adminsExist, setAdminsExist] = useState(false);

  // Check if admins already exist
  React.useEffect(() => {
    async function checkAdmins() {
      try {
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/check-exists`,
          {
            headers: {
              'Authorization': `Bearer ${publicAnonKey}`,
            }
          }
        );
        
        if (response.ok) {
          const data = await response.json();
          setAdminsExist(data.exists);
        }
      } catch (error) {
        console.error('Error checking admins:', error);
      } finally {
        setCheckingAdmins(false);
      }
    }
    
    checkAdmins();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!userId || !email || !name) {
      setError('All fields are required');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/init-super-admin`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId,
          email,
          name
        })
      });

      if (response.ok) {
        setSuccess(true);
        setTimeout(() => {
          onComplete();
        }, 2000);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to initialize super admin');
      }
    } catch (error) {
      console.error('Setup error:', error);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (checkingAdmins) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <Loader2 className="w-16 h-16 text-blue-500 mx-auto mb-4 animate-spin" />
              <p className="text-gray-600">Checking system status...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (adminsExist) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <Shield className="w-16 h-16 text-blue-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-800 mb-2">
                Admin System Already Initialized
              </h3>
              <p className="text-gray-600 mb-4">
                The super admin account has already been created. Please use the regular login form to access the admin panel.
              </p>
              <Button onClick={onComplete}>
                Close
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (success) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-green-800 mb-2">
                Super Admin Initialized!
              </h3>
              <p className="text-green-600">
                You can now log in with your Supabase Auth credentials.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Shield className="w-6 h-6 text-red-600" />
            <CardTitle>Initialize Super Admin</CardTitle>
          </div>
          <CardDescription>
            Set up the first super administrator for your ministry platform
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h4 className="font-medium text-blue-800 mb-2">Setup Instructions:</h4>
            <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
              <li>First, create a user account in your Supabase Auth dashboard</li>
              <li>Copy the User ID from the Supabase Auth users table</li>
              <li>Enter the details below to grant super admin privileges</li>
            </ol>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="userId">User ID (from Supabase Auth)</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  id="userId"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  className="pl-10"
                  required
                  disabled={loading}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Found in Supabase Dashboard → Authentication → Users
              </p>
            </div>

            <div>
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@pillarsministry.com"
                  className="pl-10"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Super Administrator"
                required
                disabled={loading}
              />
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Setting up...
                </>
              ) : (
                'Initialize Super Admin'
              )}
            </Button>
          </form>

          <div className="mt-6 text-sm text-gray-600">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="font-medium text-yellow-800 mb-1">⚠️ Important Security Note</p>
              <p className="text-yellow-700">
                This endpoint will be disabled after the first super admin is created for security.
                Only use this for initial setup.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}