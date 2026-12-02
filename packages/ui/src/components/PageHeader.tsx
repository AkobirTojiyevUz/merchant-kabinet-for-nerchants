import { ArrowLeftOutlined } from '@ant-design/icons';
import { Button, Flex, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';

interface Props {
  title: ReactNode;
  description?: ReactNode;
  /** Rendered next to the title: status badges, meta text. */
  meta?: ReactNode;
  extra?: ReactNode;
  back?: { to: string; label: ReactNode };
}

export function PageHeader({ title, description, meta, extra, back }: Props) {
  const navigate = useNavigate();

  return (
    <Flex vertical gap={8}>
      {back && (
        <Button
          type="link"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate(back.to)}
          style={{ alignSelf: 'flex-start', paddingInline: 0 }}
        >
          {back.label}
        </Button>
      )}
      <Flex align="center" gap={12} wrap>
        <Typography.Title level={3} style={{ margin: 0 }}>
          {title}
        </Typography.Title>
        {meta}
        {extra && (
          <Flex gap={8} wrap style={{ marginInlineStart: 'auto' }}>
            {extra}
          </Flex>
        )}
      </Flex>
      {description && <Typography.Text type="secondary">{description}</Typography.Text>}
    </Flex>
  );
}
