import { useState, useEffect } from 'react';
import { nodeApi } from '../api/axios';

/**
 * Custom hook to check if a feature is enabled for the current user
 * @param {string} featureName - Name of the feature to check (e.g., 'chat', 'auction')
 * @returns {Object} - { isEnabled, loading, error, reason, refetch }
 */
export const useFeatureFlag = (featureName) => {
  const [isEnabled, setIsEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reason, setReason] = useState(null);

  const checkFeature = async () => {
    setLoading(true);
    setError(null);

    try {
      let endpoint;
      switch (featureName?.toLowerCase()) {
        case 'chat':
          endpoint = '/chat/feature-check';
          break;
        case 'auction':
        case 'lelang':
          endpoint = '/auction/feature-check';
          break;
        default:
          throw new Error(`Unknown feature: ${featureName}`);
      }

      const response = await nodeApi.get(endpoint);
      const data = response.data.data;

      setIsEnabled(data.enabled || false);
      setReason(data.reason || null);
    } catch (err) {
      console.error('Error checking feature flag:', err);

      // If endpoint doesn't exist, assume feature is enabled
      if (err.response?.status === 404) {
        setIsEnabled(true);
        setReason(null);
      } else {
        setError(err.message || 'Failed to check feature status');
        setIsEnabled(false);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (featureName) {
      checkFeature();
    }
  }, [featureName]);

  return {
    isEnabled,
    loading,
    error,
    reason,
    refetch: checkFeature
  };
};

export default useFeatureFlag;
