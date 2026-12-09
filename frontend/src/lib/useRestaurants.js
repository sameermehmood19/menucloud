import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';

// Loads the restaurant list once. `restaurants` is null while loading.
export default function useRestaurants() {
  const [restaurants, setRestaurants] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      setRestaurants(await api.restaurants());
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);
  useEffect(() => { reload(); }, [reload]);

  return { restaurants, setRestaurants, error, reload };
}
