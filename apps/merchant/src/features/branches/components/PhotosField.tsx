import { DeleteOutlined, PictureOutlined, PlusOutlined, StarOutlined } from '@ant-design/icons';
import { useQueryClient } from '@tanstack/react-query';
import { Caption, feedback, RemoteImage, useAction } from '@uzcard/ui';
import { Button, Flex, Tooltip, Upload } from 'antd';
import { useTranslation } from 'react-i18next';
import { useMerchantId } from '@/shared/session/useSession';
import type { Branch, BranchPhoto } from '@/shared/types/entities';
import { Pill } from '@/shared/ui/StatusBadge';
import { branchesApi, branchKeys } from '../api';
import styles from './PhotosField.module.css';

const MAX_PHOTOS = 10;
const MAX_SIZE_MB = 5;
const TYPES = ['image/jpeg', 'image/png'];

const STATUS_TONE = { review: 'warning', rejected: 'danger' } as const;

function PhotoTile({
  photo,
  cover,
  onCover,
  onDelete,
  onExpired,
  disabled,
}: {
  photo: BranchPhoto;
  cover: boolean;
  onCover: () => void;
  onDelete: () => void;
  onExpired: () => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation('branches');
  return (
    <div className={styles.tile}>
      {/* approved photos have a permanent link; one under review or rejected is signed for an hour */}
      <RemoteImage
        src={photo.url}
        alt={photo.label}
        fallback={<PictureOutlined className={styles.placeholder} />}
        onExpired={photo.status === 'ok' ? undefined : onExpired}
      />
      <Flex vertical gap={4} className={styles.badges}>
        {cover && (
          <Pill tone="info" plain>
            {t('photos.cover')}
          </Pill>
        )}
        {photo.status !== 'ok' && <Pill tone={STATUS_TONE[photo.status]}>{t(`photos.${photo.status}`)}</Pill>}
      </Flex>
      <span className={styles.label}>{photo.label}</span>
      {!disabled && (
        <Flex className={styles.actions} gap={4}>
          {!cover && (
            <Tooltip title={t('photos.makeCover')}>
              <Button
                size="small"
                icon={<StarOutlined />}
                onClick={onCover}
                aria-label={t('photos.makeCover')}
              />
            </Tooltip>
          )}
          <Tooltip title={t('photos.delete')}>
            <Button
              size="small"
              danger
              icon={<DeleteOutlined />}
              onClick={onDelete}
              aria-label={t('photos.delete')}
            />
          </Tooltip>
        </Flex>
      )}
    </div>
  );
}

/** Branch photos are saved immediately; new ones wait for Uzcard moderation. */
export function PhotosField({ branch, disabled }: { branch: Branch; disabled?: boolean }) {
  const { t } = useTranslation('branches');
  const merchantId = useMerchantId();
  const queryClient = useQueryClient();
  const invalidate = [branchKeys.all(merchantId)];
  const photos = branch.photos;

  const upload = useAction((files: File[]) => branchesApi.uploadPhotos(merchantId, branch.id, files), {
    invalidate,
  });
  const remove = useAction((id: string) => branchesApi.deletePhoto(merchantId, branch.id, id), {
    invalidate,
  });
  const reorder = useAction((ids: string[]) => branchesApi.reorderPhotos(merchantId, branch.id, ids), {
    invalidate,
  });

  const fileError = (file: File) => {
    if (!TYPES.includes(file.type)) return t('photos.wrongType', { name: file.name });
    if (file.size > MAX_SIZE_MB * 1024 * 1024) return t('photos.tooLarge', { name: file.name });
    return null;
  };

  const uploadBatch = (batch: File[]) => {
    const valid = batch.filter((file) => {
      const error = fileError(file);
      if (error) feedback.error(error);
      return !error;
    });
    const room = MAX_PHOTOS - photos.length;
    if (valid.length > room) feedback.error(t('photos.tooMany'));
    if (room > 0 && valid.length) upload.mutate(valid.slice(0, room));
  };

  return (
    <Flex vertical gap={10}>
      <Caption>
        {t('photos.counter', { count: photos.length, max: MAX_PHOTOS })} · {t('photos.coverHint')}
      </Caption>
      <div className={styles.grid}>
        {photos.map((photo, i) => (
          <PhotoTile
            key={photo.id}
            photo={photo}
            cover={i === 0}
            disabled={disabled}
            onCover={() =>
              reorder.mutate([photo.id, ...photos.filter((p) => p.id !== photo.id).map((p) => p.id)])
            }
            onDelete={() => remove.mutate(photo.id)}
            onExpired={() =>
              void queryClient.invalidateQueries({ queryKey: branchKeys.detail(merchantId, branch.id) })
            }
          />
        ))}
        {!disabled && photos.length < MAX_PHOTOS && (
          <Upload
            multiple
            accept=".jpg,.jpeg,.png"
            showUploadList={false}
            beforeUpload={(file, batch) => {
              if (file === batch[0]) uploadBatch(batch);
              return false;
            }}
          >
            <button type="button" className={`${styles.tile} ${styles.add}`} disabled={upload.isPending}>
              <PlusOutlined />
              <span>{t('photos.add')}</span>
              <span className={styles.label}>{t('photos.formats')}</span>
            </button>
          </Upload>
        )}
      </div>
      <Caption>{t('photos.note')}</Caption>
    </Flex>
  );
}
