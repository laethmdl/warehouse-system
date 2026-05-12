'use client';

import { useState, useEffect, useCallback } from 'react';

interface UseInfiniteScrollProps<T> {
  items: T[];
  pageSize?: number;
}

interface UseInfiniteScrollReturn<T> {
  visibleItems: T[];
  hasMore: boolean;
  isLoading: boolean;
  loadMore: () => void;
  reset: () => void;
}

export function useInfiniteScroll<T>({
  items,
  pageSize = 20,
}: UseInfiniteScrollProps<T>): UseInfiniteScrollReturn<T> {
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const visibleItems = items.slice(0, page * pageSize);
  const hasMore = visibleItems.length < items.length;

  const loadMore = useCallback(() => {
    if (!isLoading && hasMore) {
      setIsLoading(true);
      // Simulate loading delay for better UX
      setTimeout(() => {
        setPage((prev) => prev + 1);
        setIsLoading(false);
      }, 300);
    }
  }, [isLoading, hasMore]);

  const reset = useCallback(() => {
    setPage(1);
    setIsLoading(false);
  }, []);

  // Reset when items change
  useEffect(() => {
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  return {
    visibleItems,
    hasMore,
    isLoading,
    loadMore,
    reset,
  };
}
