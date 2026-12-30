const ADJECTIVES = [
  'Curious', 'Midnight', 'Cosmic', 'Gentle', 'Wild', 'Silent', 'Golden', 'Lucky', 'Brave', 'Sleepy',
  'Electric', 'Misty', 'Neon', 'Chill', 'Witty', 'Mellow', 'Rainy', 'Sunny', 'Velvet', 'Lunar',
];

const NOUNS = [
  'Tiger', 'Falcon', 'Hilsa', 'Panda', 'Comet', 'Otter', 'Lotus', 'Koel', 'Fox', 'Owl',
  'Dolphin', 'Firefly', 'Raven', 'Mango', 'Nebula', 'Pixel', 'Monsoon', 'Lynx', 'Sparrow', 'Orbit',
];

const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;

export const randomAlias = () => `${pick(ADJECTIVES)} ${pick(NOUNS)}`;
