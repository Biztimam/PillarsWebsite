import React, { useEffect } from 'react';
import { useAdminAuth } from '../utils/adminAuth';
import { toast } from 'sonner@2.0.3';

export function SessionMonitor() {
  const { isAuthenticated, loading } = useAdminAuth();
  const previousAuthRef = React.useRef<boolean | null>(null);

  useEffect(() => {
    // Skip on initial load
    if (previousAuthRef.current === null) {
      previousAuthRef.current = isAuthenticated;
      return;
    }

    // Detect when user goes from authenticated to not authenticated
    if (previousAuthRef.current === true && !isAuthenticated && !loading) {
      toast.error('Your session has expired. Please log in again.', {
        duration: 5000,
        position: 'top-center'
      });
    }

    previousAuthRef.current = isAuthenticated;
  }, [isAuthenticated, loading]);

  return null; // This component doesn't render anything
}
