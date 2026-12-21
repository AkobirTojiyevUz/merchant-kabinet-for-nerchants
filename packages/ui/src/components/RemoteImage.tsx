import { useState, type ImgHTMLAttributes, type ReactNode } from 'react';

interface Props extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'onError'> {
  /** The url exactly as the server sent it: never built on the client. */
  src: string | null | undefined;
  /** Shown when there is no url, or the file does not load (missing, file service down). */
  fallback: ReactNode;
  /**
   * Called once when a url fails to load. A signed link (photo under review, one hour) may simply
   * have expired: refetch the data and the new url gets its own try.
   */
  onExpired?: () => void;
}

/**
 * An image from a server url (`<img src>` as is, no Authorization header). Approved logos and branch
 * photos come as permanent public links the browser may cache; moderation links are signed and short.
 */
export function RemoteImage({ src, fallback, onExpired, alt = '', ...rest }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  // one refetch per image: a file that is really gone must not loop through fresh signed links
  const [refetched, setRefetched] = useState(false);
  if (!src || failed === src) return <>{fallback}</>;

  return (
    <img
      {...rest}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => {
        setFailed(src);
        if (onExpired && !refetched) {
          setRefetched(true);
          onExpired();
        }
      }}
    />
  );
}
