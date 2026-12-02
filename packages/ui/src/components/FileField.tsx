import { UploadOutlined } from '@ant-design/icons';
import { Button, Upload } from 'antd';
import type { ReactNode } from 'react';
import { feedback } from '../lib/feedback';

interface Props {
  value?: File;
  onChange?: (file: File | undefined) => void;
  accept: string;
  maxSizeMb: number;
  /** Shown when the picked file exceeds `maxSizeMb`. */
  tooLargeText: string;
  buttonText: ReactNode;
}

/** Single-file picker for antd Form: keeps a File in the form value, uploads nothing by itself. */
export function FileField({ value, onChange, accept, maxSizeMb, tooLargeText, buttonText }: Props) {
  return (
    <Upload
      accept={accept}
      maxCount={1}
      fileList={value ? [{ uid: 'selected', name: value.name, status: 'done' }] : []}
      beforeUpload={(file) => {
        if (file.size > maxSizeMb * 1024 * 1024) {
          feedback.error(tooLargeText);
          return Upload.LIST_IGNORE;
        }
        onChange?.(file);
        return false;
      }}
      onRemove={() => onChange?.(undefined)}
    >
      <Button icon={<UploadOutlined />}>{buttonText}</Button>
    </Upload>
  );
}
