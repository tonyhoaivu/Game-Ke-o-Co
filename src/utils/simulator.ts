import type {
  IncomingChatEvent,
  IncomingGiftEvent,
  IncomingLikeEvent,
} from '../types/game';

const SIM_USERS = [
  { userId: 'sim_1', displayName: 'Minh Anh', uniqueId: 'minhanh.live' },
  { userId: 'sim_2', displayName: 'Hoàng Nam', uniqueId: 'hoangnam99' },
  { userId: 'sim_3', displayName: 'Thảo Vy', uniqueId: 'thaovy.cute' },
  { userId: 'sim_4', displayName: 'Quốc Bảo', uniqueId: 'quocbao_vn' },
  { userId: 'sim_5', displayName: 'Ngọc Hân', uniqueId: 'ngochan.tv' },
  { userId: 'sim_6', displayName: 'Tuấn Kiệt', uniqueId: 'tuankiet.pro' },
  { userId: 'sim_7', displayName: 'Khánh Linh', uniqueId: 'klinh.02' },
  { userId: 'sim_8', displayName: 'Đức Thịnh', uniqueId: 'ducthinh.gaming' },
  { userId: 'sim_9', displayName: 'Phương Nhi', uniqueId: 'phuongnhi_' },
  { userId: 'sim_10', displayName: 'Gia Huy', uniqueId: 'giahuy.sg' },
];

const SIM_COMMENTS = [
  'xanh',
  'XANH',
  'hồng',
  'hong',
  'Đội Xanh cố lên!',
  'Đội Hồng chiến thắng!',
  'Kéo mạnh lên anh em ơi!',
  'Mọi người thả tim liên tục nào',
  'Xanh áp đảo rồi',
  'Hồng lật kèo đi!!',
  'Tuyệt vời quá shop ơi',
  'Vào xem kéo co cuốn ghê',
];

const SIM_GIFTS: Array<{ giftName: string; coins: number; maxRepeat: number }> = [
  { giftName: 'Hoa Hồng', coins: 1, maxRepeat: 5 },
  { giftName: 'Tim Ngón Tay', coins: 5, maxRepeat: 3 },
  { giftName: 'Gấu Bông', coins: 15, maxRepeat: 1 },
  { giftName: 'Pháo Hoa', coins: 30, maxRepeat: 1 },
  { giftName: 'Kim Cương', coins: 99, maxRepeat: 1 },
  { giftName: 'Tên Lửa', coins: 199, maxRepeat: 1 },
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function createSimulatedChat(): IncomingChatEvent {
  const user = pickRandom(SIM_USERS);
  return {
    id: `sim_chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ...user,
    avatar: '',
    content: pickRandom(SIM_COMMENTS),
  };
}

export function createSimulatedLike(): IncomingLikeEvent {
  const user = pickRandom(SIM_USERS);
  const likeCount = Math.floor(Math.random() * 12) + 2;
  return {
    id: `sim_like_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ...user,
    avatar: '',
    likeCount,
  };
}

export function createSimulatedGift(forceBig = false): IncomingGiftEvent {
  const user = pickRandom(SIM_USERS);
  const pool = forceBig ? SIM_GIFTS.filter((g) => g.coins >= 15) : SIM_GIFTS;
  const gift = pickRandom(pool);
  const repeatCount =
    gift.maxRepeat > 1 ? Math.floor(Math.random() * gift.maxRepeat) + 1 : 1;

  return {
    id: `sim_gift_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ...user,
    avatar: '',
    giftName: gift.giftName,
    coins: gift.coins,
    repeatCount,
    isStreak: repeatCount > 1,
    repeatEnd: true,
  };
}
