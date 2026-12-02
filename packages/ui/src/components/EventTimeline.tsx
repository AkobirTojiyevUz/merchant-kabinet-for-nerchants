import { Timeline, Typography } from 'antd';
import type { ReactNode } from 'react';
import { formatDate, type ISODate } from '../lib/format';

export interface TimelineEvent {
  key: string;
  text: ReactNode;
  at: ISODate;
}

/** Activity history: event text with its date underneath (fits narrow drawers and phones). */
export function EventTimeline({ events }: { events: TimelineEvent[] }) {
  return (
    <Timeline
      items={events.map(({ key, text, at }) => ({
        key,
        content: (
          <>
            <div>{text}</div>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {formatDate(at, 'dateTime')}
            </Typography.Text>
          </>
        ),
      }))}
    />
  );
}
