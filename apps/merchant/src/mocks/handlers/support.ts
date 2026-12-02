import { createStore, nextId, say } from '@uzcard/mock-kit';
import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import type { ChatMessage, SendResult } from '@/features/support/types';
import { secured } from '../core/db';

const store = createStore(
  'uzcard-merchant.mock-support.v2',
  (): { threads: Record<string, ChatMessage[]> } => ({
    threads: {},
  }),
);

const GREETING = {
  ru: 'Здравствуйте! Поддержка UZCARD Merchant. Чем помочь?',
  uz: 'Assalomu alaykum! UZCARD Merchant qo‘llab-quvvatlash xizmati. Qanday yordam bera olamiz?',
};
const AUTO_REPLY = {
  ru: 'Спасибо! Специалист уже смотрит. Ответим здесь, уведомление придёт по SMS.',
  uz: 'Rahmat! Mutaxassis ko‘rib chiqmoqda. Shu yerda javob beramiz, SMS orqali xabar keladi.',
};

/** An earlier conversation, so returning users see their history rather than an empty chat. */
const EARLIER = [
  {
    fromMe: true,
    days: 6,
    ru: 'Добрый день. Терминал 10000202 не принимает рассрочку, что делать?',
    uz: 'Assalomu alaykum. 10000202 terminali muddatli to‘lovni qabul qilmayapti, nima qilish kerak?',
  },
  {
    fromMe: false,
    days: 6,
    ru: 'Здравствуйте! Процессинг не ответил на подключение. Нажмите «Повторить» в карточке терминала — обычно этого достаточно. Если ошибка останется, мы свяжемся с банком.',
    uz: 'Assalomu alaykum! Protsessing ulanishga javob bermadi. Terminal kartochkasida «Qayta urinish» tugmasini bosing — odatda shu yetarli. Xato qolsa, bank bilan bog‘lanamiz.',
  },
  {
    fromMe: false,
    days: 5,
    ru: 'Мы передали задачу в Капиталбанк, ответ ожидаем в течение рабочего дня.',
    uz: 'Vazifani Kapitalbankka yubordik, javobni ish kuni davomida kutamiz.',
  },
];

function threadOf(userId: string, request: Request) {
  store.data.threads[userId] ??= [
    ...EARLIER.map(({ fromMe, days, ...text }, i) => ({
      id: nextId('msg'),
      fromMe,
      text: say(request, text),
      at: dayjs()
        .subtract(days, 'day')
        .hour(11)
        .minute(i * 7)
        .toISOString(),
    })),
    {
      id: nextId('msg'),
      fromMe: false,
      text: say(request, GREETING),
      at: dayjs().subtract(1, 'minute').toISOString(),
    },
  ];
  return store.data.threads[userId];
}

/** Operator replies are stored with a future timestamp and appear once that moment has passed. */
const visible = (messages: ChatMessage[]) => messages.filter((m) => !dayjs(m.at).isAfter(dayjs()));

export const supportHandlers = [
  secured.get('/support/messages', null, ({ request, user }) => {
    const thread = threadOf(user.id, request);
    store.persist();
    return HttpResponse.json(visible(thread));
  }),

  secured.post('/support/messages', null, async ({ request, user }) => {
    const { text } = (await request.json()) as { text: string };
    const thread = threadOf(user.id, request);
    const message: ChatMessage = {
      id: nextId('msg'),
      fromMe: true,
      text: text.trim(),
      at: dayjs().toISOString(),
    };
    const replyAt = dayjs().add(2, 'second').toISOString();
    thread.push(message, { id: nextId('msg'), fromMe: false, text: say(request, AUTO_REPLY), at: replyAt });
    store.persist();
    const body: SendResult = { message, replyAt };
    return HttpResponse.json(body, { status: 201 });
  }),
];
