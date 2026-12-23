import { Avatar, Dropdown, Flex, Grid, Typography, type MenuProps } from 'antd';
import type { ReactNode } from 'react';

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

interface Props {
  name: string;
  caption?: ReactNode;
  menu: MenuProps;
}

/** Avatar + name in the header; opens the account menu. Name is hidden on small screens. */
export function UserMenu({ name, caption, menu }: Props) {
  const screens = Grid.useBreakpoint();

  return (
    <Dropdown trigger={['click']} menu={menu}>
      <Flex align="center" gap={10} style={{ flex: 'none', cursor: 'pointer' }} role="button" tabIndex={0}>
        <Avatar
          size={40}
          style={{ background: 'var(--brand-primary)', color: 'var(--color-on-primary)', fontWeight: 700 }}
        >
          {initials(name)}
        </Avatar>
        {screens.md && (
          <Flex vertical>
            <Typography.Text strong style={{ fontSize: 13 }}>
              {name}
            </Typography.Text>
            {caption && (
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {caption}
              </Typography.Text>
            )}
          </Flex>
        )}
      </Flex>
    </Dropdown>
  );
}
