import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { trackPageView } from '../lib/analytics';

export const useAnalytics = () => {
  const [location] = useLocation();
  const prevLocationRef = useRef<string>(location);
  const initialTrackRef = useRef(false);
  
  useEffect(() => {
    if (!initialTrackRef.current) {
      trackPageView(location);
      initialTrackRef.current = true;
    } else if (location !== prevLocationRef.current) {
      trackPageView(location);
      prevLocationRef.current = location;
    }
  }, [location]);
};
