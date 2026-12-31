// Why he fell, as the end of a sentence. The ride of src/ride/ gives a short code in info.reason, the stand-in the words themselves.
export const FELL: Record<string, string> = { nose: 'over the nose', tail: 'off the back', rail: 'off the side', flip: 'the board turned over', slip: 'your feet slipped', legs: 'your legs gave way', launch: 'you were thrown clear', swept: 'the water swept you off', reef: 'you hit the bottom', slow: 'too slow, the board sank', bail: 'you bailed out' };
// '' for anything unknown, and for 'none', which the ride says while he is up
export const plain = (reason: string | null | undefined): string => Object.hasOwn(FELL, reason ?? '') ? FELL[reason!] : /^(over|off) the [a-z ]+$/.test(reason!) ? reason! : '';
