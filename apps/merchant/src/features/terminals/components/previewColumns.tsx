import { Pill } from '@uzcard/ui';
import { Flex, type TableProps } from 'antd';
import type { ReactNode } from 'react';
import type { PreviewRow } from '../types';

interface Options {
  phone: boolean;
  noBranch: string;
  /** Why the terminal is left out; empty — nothing to say. */
  note: (row: PreviewRow) => ReactNode;
}

/** TID, branch and note of a product change: three columns, or one stacked column on a phone. */
export function previewColumns({ phone, noBranch, note }: Options): TableProps<PreviewRow>['columns'] {
  const pill = (row: PreviewRow) => {
    const text = note(row);
    return (
      text && (
        <Pill tone="neutral" plain>
          {text}
        </Pill>
      )
    );
  };
  if (phone) {
    return [
      {
        key: 'terminal',
        render: (_, row) => (
          <Flex vertical gap={4} align="start">
            <b className="mono">{row.tid}</b>
            <span>{row.branchName ?? noBranch}</span>
            {pill(row)}
          </Flex>
        ),
      },
    ];
  }
  return [
    { key: 'tid', dataIndex: 'tid', render: (tid: string) => <b className="mono">{tid}</b> },
    { key: 'branch', dataIndex: 'branchName', render: (name: string | null) => name ?? noBranch },
    { key: 'note', align: 'right', render: (_, row) => pill(row) },
  ];
}
