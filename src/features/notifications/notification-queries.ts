import { infiniteQueryOptions } from '@tanstack/react-query';

import { api } from '@/features/session/api';
import type { FeedbackType, Message } from '@/sdk/types';

export type InboxSection = 'all' | FeedbackType | 'mentions';

const notificationKeys = {
  section: (section: InboxSection) => ['notifications', section] as const,
};

interface InboxPage {
  items: Message[];
  hasMore: boolean;
  next: string | number | undefined;
}

export function inboxQuery(section: InboxSection) {
  return infiniteQueryOptions({
    queryKey: notificationKeys.section(section),
    queryFn: async ({ pageParam, signal }): Promise<InboxPage> => {
      if (section === 'all') {
        const page = await api.messages.feed({ cursor: typeof pageParam === 'string' ? pageParam : undefined }, signal);
        return { items: page.items, hasMore: page.hasMore, next: page.nextCursor };
      }
      const offset = typeof pageParam === 'number' ? pageParam : 0;
      const page =
        section === 'mentions' ? await api.messages.mentions({ offset }, signal) : await api.messages.feedback(section, { offset }, signal);
      return { items: page.items, hasMore: page.hasMore, next: page.nextOffset };
    },
    initialPageParam: undefined as string | number | undefined,
    getNextPageParam: (last) => (last.hasMore ? last.next : undefined),
    staleTime: 60_000,
  });
}
