import type { MessageInstance } from 'antd/es/message/interface';

/**
 * antd's `message` must come from <App> to pick up the theme. The bridge component
 * registers it here so non-React code (query cache callbacks) can show toasts too.
 */
let instance: MessageInstance | null = null;

export const feedback = {
  register(api: MessageInstance) {
    instance = api;
  },
  success(text: string) {
    void instance?.success(text);
  },
  error(text: string) {
    void instance?.error(text);
  },
  info(text: string) {
    void instance?.info(text);
  },
};
