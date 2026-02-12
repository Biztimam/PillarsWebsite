import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Activity } from 'lucide-react';
import { projectId } from '../../utils/supabase/info';
import { useAdminAuth } from '../../utils/adminAuth';

interface LiveStats {
  totalViews: number;
  contacts: number;
  recentDownloads: number;
  subscriptions: number;
  newSubscribers: number;
}

interface LiveStatisticsCardProps {
  className?: string;
  refreshInterval?: number;
}

export function LiveStatisticsCard({ 
  className = '', 
  refreshInterval = 30000 
}: LiveStatisticsCardProps) {
  const { getAccessToken, isAuthenticated } = useAdminAuth();
  const [stats, setStats] = useState<LiveStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    if (isAuthenticated) {
      fetchLiveStats();
      
      const interval = setInterval(() => {
        fetchLiveStats();
      }, refreshInterval);
      
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, refreshInterval]);

  const fetchLiveStats = async () => {
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        console.error('No access token available');
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/stats?realtime=true`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        
        // Log the data to help debug
        console.log('Live Stats Data Received:', {
          recentDownloads: data.recentDownloads,
          newSubscribers: data.newSubscribers,
          totalDownloads: data.totalDownloads,
          subscriptions: data.subscriptions
        });
        
        setStats({
          totalViews: data.totalViews || 0,
          contacts: data.contacts || 0,
          recentDownloads: data.recentDownloads ?? 0,
          subscriptions: data.subscriptions || 0,
          newSubscribers: data.newSubscribers ?? 0,
        });
        setLastUpdate(new Date());
      } else {
        console.error('Error fetching live stats:', response.statusText);
      }
    } catch (error) {
      console.error('Error fetching live stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className={`border-0 shadow-lg ${className}`}>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Activity className="w-5 h-5 mr-2 text-green-500 animate-pulse" />
            Live Statistics
            <Badge variant="secondary" className="ml-2 animate-pulse bg-green-100 text-green-800">
              Live
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-6 bg-gray-300 rounded w-1/2"></div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`border-0 shadow-lg ${className}`}>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Activity className="w-5 h-5 mr-2 text-green-500" />
          Live Statistics
          <Badge variant="secondary" className="ml-2 animate-pulse bg-green-100 text-green-800">
            Live
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-gray-600">Total Views</span>
          <span className="font-semibold text-lg text-gray-900">
            {stats?.totalViews?.toLocaleString() || 0}
          </span>
        </div>
        
        <div className="flex items-center justify-between">
          <span className="text-gray-600">Pending Contacts</span>
          <Badge variant="secondary" className="text-base px-3 py-1">
            {stats?.contacts || 0}
          </Badge>
        </div>
        
        <div className="flex items-center justify-between">
          <span className="text-gray-600">Recent Downloads</span>
          <span className="font-semibold text-lg text-blue-600">
            {stats?.recentDownloads !== undefined ? stats.recentDownloads.toLocaleString() : '0'}
          </span>
        </div>
        
        <div className="flex items-center justify-between">
          <span className="text-gray-600">New Subscribers</span>
          <span className="font-semibold text-lg text-green-600">
            +{stats?.newSubscribers !== undefined ? stats.newSubscribers.toLocaleString() : '0'}
          </span>
        </div>
        
        <div className="text-xs text-gray-500 text-center pt-2 border-t">
          <div>Last updated: {lastUpdate.toLocaleTimeString()}</div>
          <div className="mt-1">Updates every {refreshInterval / 1000} seconds</div>
          <div className="mt-1 text-gray-400">Real-time data from last 24 hours</div>
        </div>
      </CardContent>
    </Card>
  );
}
