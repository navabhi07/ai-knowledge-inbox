import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useAsync } from './useAsync.js';

export function useItems() {
  const [items, setItems] = useState([]);
  const load = useCallback(async () => setItems((await api.listItems()).items), []);
  const { run, loading, error } = useAsync(load);

  useEffect(() => {
    run();
  }, [run]);

  const addItem = useCallback(async (input) => {
    const { item } = await api.ingest(input);
    setItems((current) => [item, ...current.filter((existing) => existing.id !== item.id)]);
    return item;
  }, []);

  return { items, loading, error, addItem };
}
