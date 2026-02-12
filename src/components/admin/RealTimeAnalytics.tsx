import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { 
  TrendingUp, 
  Users, 
  Download, 
  Eye, 
  FileText, 
  BookOpen,
  Activity,
  Calendar,
  Clock,
  Zap,
  Target,
  BarChart3,
  MessageSquare
} from 'lucide-react';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { useAdminAuth } from '../../utils/adminAuth';

interface AnalyticsData {
  totalViews: number;
  totalDownloads: number;
  totalTeachings: number;
  totalBlogPosts: number;
  totalSubscribers: number;
  engagementRate: number;
  downloadRate: number;
  popularContent: Array<{
    id: string;
    title: string;
    views: number;
    downloads: number;
    type: string;
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    content: string;
    timestamp: string;
    type: string;
  }>;
  timeStats: {
    today: { views: number; downloads: number; };
    thisWeek: { views: number; downloads: number; };
    thisMonth: { views: number; downloads: number; };
  };
}

interface RealTimeAnalyticsProps {
  onClose: () => void;
}

export function RealTimeAnalytics({ onClose }: RealTimeAnalyticsProps) {
  const { getAccessToken, loading: authLoading, isAuthenticated } = useAdminAuth();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    // Only fetch once auth is loaded and user is authenticated
    if (!authLoading && isAuthenticated) {
      fetchAnalytics();
      
      // Set up real-time updates every 15 seconds
      const interval = setInterval(() => {
        fetchAnalytics();
        setLastUpdate(new Date());
      }, 15000);
      
      return () => clearInterval(interval);
    } else if (!authLoading && !isAuthenticated) {
      // If not authenticated, stop loading
      setLoading(false);
    }
  }, [authLoading, isAuthenticated]);

  const fetchAnalytics = async () => {
    try {
      const accessToken = await getAccessToken();
      
      console.log('Fetching analytics with access token:', accessToken ? 'Token present' : 'No token');
      
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/analytics`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken || publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setAnalytics(data);
      } else {
        const errorText = await response.text();
        console.error('Error fetching analytics:', errorText);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (action: string) => {
    switch (action) {
      case 'download':
        return Download;
      case 'view':
        return Eye;
      case 'subscribe':
        return Users;
      default:
        return Activity;
    }
  };

  const getActivityColor = (action: string) => {
    switch (action) {
      case 'download':
        return 'text-green-600';
      case 'view':
        return 'text-blue-600';
      case 'subscribe':
        return 'text-purple-600';
      default:
        return 'text-gray-600';
    }
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffMs = now.getTime() - time.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-gray-300 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-300 rounded w-3/4"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Live Status */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-green-500" />
            <Badge variant="secondary" className="animate-pulse bg-green-100 text-green-800">
              LIVE
            </Badge>
          </div>
          <div className="text-sm text-gray-600">
            Last updated: {lastUpdate.toLocaleTimeString()}
          </div>
        </div>
        <Button variant="outline" onClick={onClose}>
          Close Analytics
        </Button>
      </div>

      {/* Key Metrics */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card key="metric-views" className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-blue-800">Total Views</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-900">{analytics?.totalViews?.toLocaleString()}</div>
            <div className="flex items-center gap-1 text-sm text-blue-700">
              <TrendingUp className="w-3 h-3" />
              +{analytics?.timeStats.today.views} today
            </div>
          </CardContent>
        </Card>

        <Card key="metric-downloads" className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-green-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-green-800">Total Downloads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-900">{analytics?.totalDownloads?.toLocaleString()}</div>
            <div className="flex items-center gap-1 text-sm text-green-700">
              <Download className="w-3 h-3" />
              +{analytics?.timeStats.today.downloads} today
            </div>
          </CardContent>
        </Card>

        <Card key="metric-engagement" className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-purple-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-purple-800">Engagement Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-900">{analytics?.engagementRate}%</div>
            <div className="flex items-center gap-1 text-sm text-purple-700">
              <Target className="w-3 h-3" />
              Above average
            </div>
          </CardContent>
        </Card>

        <Card key="metric-download-rate" className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-orange-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-orange-800">Download Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-900">{analytics?.downloadRate}%</div>
            <div className="flex items-center gap-1 text-sm text-orange-700">
              <BarChart3 className="w-3 h-3" />
              Views → Downloads
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Time-based Analytics */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card key="time-period-stats" className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Clock className="w-5 h-5 mr-2 text-blue-500" />
              Time Period Stats
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
              <div>
                <div className="font-medium text-blue-900">Today</div>
                <div className="text-sm text-blue-700">Views / Downloads</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-blue-900">{analytics?.timeStats.today.views}</div>
                <div className="text-sm text-blue-700">{analytics?.timeStats.today.downloads}</div>
              </div>
            </div>
            
            <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
              <div>
                <div className="font-medium text-green-900">This Week</div>
                <div className="text-sm text-green-700">Views / Downloads</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-green-900">{analytics?.timeStats.thisWeek.views}</div>
                <div className="text-sm text-green-700">{analytics?.timeStats.thisWeek.downloads}</div>
              </div>
            </div>
            
            <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
              <div>
                <div className="font-medium text-purple-900">This Month</div>
                <div className="text-sm text-purple-700">Views / Downloads</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-purple-900">{analytics?.timeStats.thisMonth.views}</div>
                <div className="text-sm text-purple-700">{analytics?.timeStats.thisMonth.downloads}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card key="popular-content" className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="w-5 h-5 mr-2 text-orange-500" />
              Popular Content
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics?.popularContent?.map((content, index) => (
                <div key={`${content.id}-${index}`} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-6 h-6 bg-orange-100 text-orange-800 rounded-full text-sm font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <div className="font-medium text-gray-900 text-sm">{content.title}</div>
                      <div className="flex items-center gap-2 text-xs text-gray-600">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {content.views}
                        </span>
                        {content.downloads > 0 && (
                          <span className="flex items-center gap-1">
                            <Download className="w-3 h-3" />
                            {content.downloads}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {content.type}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card key="recent-activity" className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Activity className="w-5 h-5 mr-2 text-green-500" />
              Recent Activity
              <Badge variant="secondary" className="ml-2 animate-pulse">Live</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics?.recentActivity?.map((activity, index) => {
                const ActivityIcon = getActivityIcon(activity.action);
                const colorClass = getActivityColor(activity.action);
                
                return (
                  <div key={`${activity.id}-${index}`} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                    <ActivityIcon className={`w-4 h-4 mt-0.5 ${colorClass}`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900">
                        {activity.action === 'download' && 'Downloaded'}
                        {activity.action === 'view' && 'Viewed'}
                        {activity.action === 'subscribe' && 'Subscribed to'}
                      </div>
                      <div className="text-sm text-gray-600 truncate">{activity.content}</div>
                      <div className="text-xs text-gray-500">{formatTimeAgo(activity.timestamp)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Content Overview */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card key="content-teachings" className="border-0 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <FileText className="w-4 h-4 mr-2" />
              Teachings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.totalTeachings}</div>
            <div className="text-sm text-gray-600">Total content</div>
          </CardContent>
        </Card>

        <Card key="content-blogs" className="border-0 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <MessageSquare className="w-4 h-4 mr-2" />
              Blog Posts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.totalBlogPosts}</div>
            <div className="text-sm text-gray-600">Published articles</div>
          </CardContent>
        </Card>

        <Card key="content-subscribers" className="border-0 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Users className="w-4 h-4 mr-2" />
              Subscribers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.totalSubscribers}</div>
            <div className="text-sm text-gray-600">Newsletter members</div>
          </CardContent>
        </Card>

        <Card key="content-avg" className="border-0 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <BarChart3 className="w-4 h-4 mr-2" />
              Avg. Per Content
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics?.totalTeachings ? Math.round(analytics.totalViews / analytics.totalTeachings) : 0}
            </div>
            <div className="text-sm text-gray-600">Views per teaching</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}