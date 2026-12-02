const OPEN_EVENT = 'uzcard:support-chat-open';

/** Opens the support chat from anywhere (banners, error states) without prop drilling. */
export const openSupportChat = () => window.dispatchEvent(new Event(OPEN_EVENT));

export const onSupportChatOpen = (listener: () => void) => {
  window.addEventListener(OPEN_EVENT, listener);
  return () => window.removeEventListener(OPEN_EVENT, listener);
};
