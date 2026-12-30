import type {
  CalendarRegion,
  LiturgicalColor,
  LiturgicalDayInfo,
  MassReadingRef,
} from '@/types/verbum';

export const CALENDAR_REGION_LABELS: Record<
  CalendarRegion,
  { name: string; subtitle: string }
> = {
  philippines: {
    name: 'Philippines (CBCP)',
    subtitle: 'Includes Santo Niño, St. Lorenzo Ruiz, St. Pedro Calungsod & Simbang Gabi',
  },
  general: {
    name: 'General Roman Calendar',
    subtitle: 'Universal Roman Rite feasts, solemnities, and liturgical seasons',
  },
  usa: {
    name: 'United States (USCCB)',
    subtitle: 'Includes US feasts such as St. Kateri Tekakwitha & St. Elizabeth Ann Seton',
  },
};

export const LITURGICAL_COLOR_STYLES: Record<
  LiturgicalColor,
  { label: string; bg: string; fg: string; border: string; hex: string }
> = {
  white: {
    label: 'White · Gold',
    bg: 'rgba(218, 185, 114, 0.16)',
    fg: '#F4DFB0',
    border: 'rgba(218, 185, 114, 0.42)',
    hex: '#D4AF37',
  },
  red: {
    label: 'Red',
    bg: 'rgba(184, 52, 52, 0.18)',
    fg: '#F8B4B4',
    border: 'rgba(184, 52, 52, 0.45)',
    hex: '#B83434',
  },
  green: {
    label: 'Green',
    bg: 'rgba(46, 125, 86, 0.18)',
    fg: '#A7E3C1',
    border: 'rgba(46, 125, 86, 0.45)',
    hex: '#2E7D56',
  },
  violet: {
    label: 'Violet',
    bg: 'rgba(124, 77, 158, 0.18)',
    fg: '#DFC7F2',
    border: 'rgba(124, 77, 158, 0.45)',
    hex: '#7C4D9E',
  },
  rose: {
    label: 'Rose',
    bg: 'rgba(196, 115, 145, 0.18)',
    fg: '#F5C8D8',
    border: 'rgba(196, 115, 145, 0.45)',
    hex: '#C47391',
  },
};

/** Anonymous Gregorian Easter algorithm (returns UTC Date for Easter Sunday). */
export function computeEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=Mar, 4=Apr
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function diffDays(a: Date, b: Date): number {
  const msPerDay = 86_400_000;
  return Math.round((a.getTime() - b.getTime()) / msPerDay);
}

function toISODate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getFirstSundayOfAdvent(year: number): Date {
  const christmas = new Date(Date.UTC(year, 11, 25));
  const dow = christmas.getUTCDay(); // 0=Sun..6=Sat
  const daysBackTo4thSunday = dow === 0 ? 7 : dow;
  return addDays(christmas, -(daysBackTo4thSunday + 21));
}

function getNthWeekdayOfMonth(
  year: number,
  monthZeroBased: number,
  weekday: number,
  nth: number,
): Date {
  const first = new Date(Date.UTC(year, monthZeroBased, 1));
  const offset = (weekday - first.getUTCDay() + 7) % 7;
  return new Date(Date.UTC(year, monthZeroBased, 1 + offset + (nth - 1) * 7));
}

interface FeastEntry {
  title: string;
  rank: LiturgicalDayInfo['rank'];
  color: LiturgicalColor;
  saintNote: string;
  readings?: MassReadingRef[];
}

const DEC_29_READINGS: MassReadingRef[] = [
  {
    label: 'First Reading',
    bookId: '1-john',
    chapter: 2,
    verseStart: 3,
    verseEnd: 11,
    mood: 'kindness',
    mediaId: 'vid-sanctuary-candle',
    teaser: 'St. John · CCC 1825',
    ccc: [
      {
        paragraph: 1825,
        title: 'Abiding in the Light of Charity',
        summary: 'Whoever loves brother and sister abides in the warm light of Christ with no cause for stumbling.',
        vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P66.HTM',
      },
    ],
    saintQuote: {
      quote: 'Where charity and tenderness dwell, God Himself is truly present.',
      author: 'St. Augustine of Hippo',
      title: 'Doctor of the Church',
    },
  },
  {
    label: 'Responsorial Psalm',
    bookId: 'psalms',
    chapter: 96,
    verseStart: 1,
    verseEnd: 6,
    responseRefrain: 'Let the heavens be glad and the earth rejoice!',
    mood: 'joy',
    mediaId: 'vid-cologne-cathedral',
    teaser: 'St. Augustine · CCC 2639',
    ccc: [
      {
        paragraph: 2639,
        title: 'Sing a New Song to the Lord',
        summary: 'Praise greets God with joyful song, proclaiming His goodness and salvation day after day.',
        vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P9B.HTM',
      },
    ],
    saintQuote: {
      quote: 'Sing to the Lord a new song—let your whole life become a melody of joy.',
      author: 'St. Augustine of Hippo',
      title: 'Exposition on Psalm 96',
    },
  },
  {
    label: 'Gospel',
    bookId: 'luke',
    chapter: 2,
    verseStart: 22,
    verseEnd: 35,
    mood: 'peace',
    mediaId: 'vid-nativity-creche',
    teaser: 'St. Cyril · CCC 529',
    ccc: [
      {
        paragraph: 529,
        title: 'Presentation of the Lord & Canticle of Simeon',
        summary: 'Simeon recognizes the Christ Child as the Light of the nations, bringing deep peace to every expectant heart.',
        vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P1L.HTM',
      },
    ],
    saintQuote: {
      quote: 'Hold Christ in the arms of your heart, and you too will know Simeon’s unshakable peace.',
      author: 'St. Cyril of Alexandria',
      title: 'Doctor of the Church',
    },
  },
];

const CHRISTMAS_OCTAVE_READINGS: Record<number, MassReadingRef[]> = {
  25: [
    {
      label: 'First Reading',
      bookId: 'isaiah',
      chapter: 52,
      verseStart: 7,
      verseEnd: 10,
      mood: 'joy',
      mediaId: 'vid-golden-rays',
      teaser: 'St. Leo the Great · CCC 456',
      ccc: [
        {
          paragraph: 456,
          title: 'Good News of Peace and Salvation',
          summary: 'The birth of Christ proclaims peace and reveals God’s saving love to the ends of the earth.',
          vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P1J.HTM',
        },
      ],
      saintQuote: {
        quote: 'Christian, remember your dignity; on this day our Savior was born for us.',
        author: 'St. Leo the Great',
        title: 'Christmas Homily',
      },
    },
    {
      label: 'Responsorial Psalm',
      bookId: 'psalms',
      chapter: 98,
      verseStart: 1,
      verseEnd: 6,
      responseRefrain: 'All the ends of the earth have seen the saving power of God.',
      mood: 'gratitude',
      mediaId: 'vid-dawn-clouds',
      teaser: 'St. Francis · CCC 525',
      ccc: [
        {
          paragraph: 525,
          title: 'The Wonder of Bethlehem',
          summary: 'Jesus was born in humble wonder so that all creation might sing of His faithful mercy.',
          vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P1L.HTM',
        },
      ],
      saintQuote: {
        quote: 'Christmas is the feast of feasts, when heaven leaned down to embrace earth.',
        author: 'St. Francis of Assisi',
        title: 'Greccio Tradition',
      },
    },
    {
      label: 'Gospel',
      bookId: 'john',
      chapter: 1,
      verseStart: 1,
      verseEnd: 14,
      mood: 'hope',
      mediaId: 'art-nativity',
      teaser: 'St. Athanasius · CCC 461',
      ccc: [
        {
          paragraph: 461,
          title: 'The Word Became Flesh',
          summary: 'The eternal Word took flesh and dwelt among us, full of grace and truth.',
          vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P1J.HTM',
        },
      ],
      saintQuote: {
        quote: 'The Word became flesh so that humanity might share in the light and joy of God.',
        author: 'St. Athanasius',
        title: 'On the Incarnation',
      },
    },
  ],
  29: DEC_29_READINGS,
  30: [
    {
      label: 'First Reading',
      bookId: '1-john',
      chapter: 2,
      verseStart: 12,
      verseEnd: 17,
      mood: 'courage',
      mediaId: 'vid-candlelight',
      teaser: 'St. John · CCC 2826',
      ccc: [
        {
          paragraph: 2826,
          title: 'Doing the Will of the Father',
          summary: 'Whoever does the Father’s will abides forever in grace and inner strength.',
          vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__PA1.HTM',
        },
      ],
      saintQuote: {
        quote: 'The world passes away, yet love offered to God endures forever.',
        author: 'St. Augustine of Hippo',
        title: 'Homilies on 1 John',
      },
    },
    {
      label: 'Responsorial Psalm',
      bookId: 'psalms',
      chapter: 96,
      verseStart: 7,
      verseEnd: 10,
      responseRefrain: 'Let the heavens be glad and the earth rejoice!',
      mood: 'joy',
      mediaId: 'vid-golden-rays',
      teaser: 'St. Benedict · CCC 2639',
      ccc: [
        {
          paragraph: 2639,
          title: 'Give Glory to the Lord',
          summary: 'Worship in holy splendor lifts the heart into the steady joy of God’s reign.',
          vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P9B.HTM',
        },
      ],
      saintQuote: {
        quote: 'Let nothing be preferred to the praise and love of Christ.',
        author: 'St. Benedict of Nursia',
        title: 'Rule of St. Benedict',
      },
    },
    {
      label: 'Gospel',
      bookId: 'luke',
      chapter: 2,
      verseStart: 36,
      verseEnd: 40,
      mood: 'hope',
      mediaId: 'art-holy-family',
      teaser: 'St. Ambrose · CCC 531',
      ccc: [
        {
          paragraph: 531,
          title: 'Anna’s Joyful Witness & the Hidden Life',
          summary: 'Anna gave thanks to God and spoke of the Child to all awaiting redemption, as Jesus grew strong in wisdom and grace.',
          vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P1L.HTM',
        },
      ],
      saintQuote: {
        quote: 'Faithful prayer ripens the heart to recognize Christ with joy.',
        author: 'St. Ambrose of Milan',
        title: 'Commentary on Luke',
      },
    },
  ],
  31: [
    {
      label: 'First Reading',
      bookId: '1-john',
      chapter: 2,
      verseStart: 18,
      verseEnd: 21,
      mood: 'hope',
      mediaId: 'vid-dawn-clouds',
      teaser: 'St. John · CCC 158',
      ccc: [
        {
          paragraph: 158,
          title: 'Anointed by the Holy One',
          summary: 'Through the gift of the Spirit, believers abide steadily in the truth of Christ.',
          vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__PX.HTM',
        },
      ],
      saintQuote: {
        quote: 'Give thanks for the year that closes, and step into the new year in Christ’s light.',
        author: 'St. John Chrysostom',
        title: 'Doctor of the Church',
      },
    },
    {
      label: 'Responsorial Psalm',
      bookId: 'psalms',
      chapter: 96,
      verseStart: 1,
      verseEnd: 2,
      responseRefrain: 'Let the heavens be glad and the earth rejoice!',
      mood: 'gratitude',
      mediaId: 'vid-golden-rays',
      teaser: 'St. Augustine · CCC 2637',
      ccc: [
        {
          paragraph: 2637,
          title: 'Proclaiming Salvation Day by Day',
          summary: 'Every turning of the calendar is an invitation to bless God’s name with fresh gratitude.',
          vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P9A.HTM',
        },
      ],
      saintQuote: {
        quote: 'Gratitude turns every ending into a doorway of grace.',
        author: 'St. Francis de Sales',
        title: 'Doctor of the Church',
      },
    },
    {
      label: 'Gospel',
      bookId: 'john',
      chapter: 1,
      verseStart: 1,
      verseEnd: 18,
      mood: 'hope',
      mediaId: 'art-nativity',
      teaser: 'St. Irenaeus · CCC 456',
      ccc: [
        {
          paragraph: 456,
          title: 'Grace Upon Grace',
          summary: 'From Christ’s fullness we have all received grace upon grace—light shining gently in every darkness.',
          vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P1J.HTM',
        },
      ],
      saintQuote: {
        quote: 'From His fullness we receive grace upon grace for every tomorrow.',
        author: 'St. Irenaeus of Lyons',
        title: 'Doctor of the Church',
      },
    },
  ],
};

// Uplifting Roman Lectionary rotation for weekdays & Sundays across seasons
const SEASONAL_WEEKDAY_SETS: Record<string, MassReadingRef[][]> = {
  Christmas: [DEC_29_READINGS, CHRISTMAS_OCTAVE_READINGS[30], CHRISTMAS_OCTAVE_READINGS[31]],
  Advent: [
    [
      {
        label: 'First Reading',
        bookId: 'isaiah',
        chapter: 40,
        verseStart: 1,
        verseEnd: 5,
        mood: 'comfort',
        mediaId: 'vid-candlelight',
        teaser: 'Isaiah · CCC 524',
        ccc: [{ paragraph: 524, title: 'Advent Expectation', summary: 'Advent awakens joyful expectation as God speaks tenderly to comfort His people.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P1L.HTM' }],
        saintQuote: { quote: 'Prepare room in your heart; the Lord comes softly with mercy.', author: 'St. Bernard of Clairvaux', title: 'Advent Sermons' },
      },
      {
        label: 'Responsorial Psalm',
        bookId: 'psalms',
        chapter: 85,
        verseStart: 9,
        verseEnd: 13,
        responseRefrain: 'Lord, let us see your kindness, and grant us your salvation.',
        mood: 'peace',
        mediaId: 'vid-dawn-clouds',
        teaser: 'Psalm 85 · CCC 2305',
        ccc: [{ paragraph: 2305, title: 'Kindness and Truth Meet', summary: 'In Christ, kindness and truth meet, and justice and peace embrace.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P81.HTM' }],
        saintQuote: { quote: 'Mercy and peace kiss wherever Christ is welcomed.', author: 'St. Augustine of Hippo', title: 'Doctor of the Church' },
      },
      {
        label: 'Gospel',
        bookId: 'luke',
        chapter: 1,
        verseStart: 26,
        verseEnd: 38,
        mood: 'hope',
        mediaId: 'art-annunciation',
        teaser: 'Mary’s Fiat · CCC 494',
        ccc: [{ paragraph: 494, title: 'Full of Grace', summary: 'Mary welcomes God’s messenger with serene wonder and trusting surrender.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P1K.HTM' }],
        saintQuote: { quote: 'Say your gentle “yes” to God today, and grace will do the rest.', author: 'St. Thérèse of Lisieux', title: 'Doctor of the Church' },
      },
    ],
  ],
  Lent: [
    [
      {
        label: 'First Reading',
        bookId: 'joel',
        chapter: 2,
        verseStart: 12,
        verseEnd: 13,
        mood: 'comfort',
        mediaId: 'vid-candlelight',
        teaser: 'Joel · CCC 1430',
        ccc: [{ paragraph: 1430, title: 'Return with All Your Heart', summary: 'Interior conversion returns us to a gracious, merciful God slow to anger and rich in kindness.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P4B.HTM' }],
        saintQuote: { quote: 'God waits not to scold us, but to welcome us home in mercy.', author: 'St. Francis de Sales', title: 'Doctor of the Church' },
      },
      {
        label: 'Responsorial Psalm',
        bookId: 'psalms',
        chapter: 51,
        verseStart: 10,
        verseEnd: 12,
        responseRefrain: 'Create a clean heart in me, O God.',
        mood: 'peace',
        mediaId: 'vid-flowing-water',
        teaser: 'Psalm 51 · CCC 1432',
        ccc: [{ paragraph: 1432, title: 'A Renewed Spirit', summary: 'God’s grace creates a clean heart and restores the joy of His salvation.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P4B.HTM' }],
        saintQuote: { quote: 'Ask God for a joyful and willing spirit each morning.', author: 'St. John Chrysostom', title: 'Doctor of the Church' },
      },
      {
        label: 'Gospel',
        bookId: 'matthew',
        chapter: 11,
        verseStart: 28,
        verseEnd: 30,
        mood: 'comfort',
        mediaId: 'art-good-shepherd',
        teaser: 'St. Teresa · CCC 2606',
        ccc: [{ paragraph: 2606, title: 'Gentle and Humble of Heart', summary: 'Christ’s yoke is easy and His burden light when carried in communion with Him.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P93.HTM' }],
        saintQuote: { quote: 'Rest your tired heart in the gentleness of Jesus.', author: 'St. Teresa of Ávila', title: 'Doctor of the Church' },
      },
    ],
  ],
  Easter: [
    [
      {
        label: 'First Reading',
        bookId: 'acts',
        chapter: 2,
        verseStart: 42,
        verseEnd: 47,
        mood: 'joy',
        mediaId: 'vid-golden-rays',
        teaser: 'Acts 2 · CCC 949',
        ccc: [{ paragraph: 949, title: 'Communion in Gladness', summary: 'The early Church broke bread with glad and generous hearts, praising God together.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P2B.HTM' }],
        saintQuote: { quote: 'We are an Easter people, and Alleluia is our song.', author: 'St. Augustine of Hippo', title: 'Doctor of the Church' },
      },
      {
        label: 'Responsorial Psalm',
        bookId: 'psalms',
        chapter: 118,
        verseStart: 1,
        verseEnd: 4,
        responseRefrain: 'Give thanks to the Lord, for he is good; his mercy endures forever.',
        mood: 'gratitude',
        mediaId: 'vid-dawn-clouds',
        teaser: 'Psalm 118 · CCC 1166',
        ccc: [{ paragraph: 1166, title: 'Easter Rejoicing', summary: 'Every Resurrection dawn calls us to proclaim that the Lord’s mercy endures forever.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P39.HTM' }],
        saintQuote: { quote: 'Rejoice always in the Risen Lord who makes all things new.', author: 'St. Philip Neri', title: 'Apostle of Joy' },
      },
      {
        label: 'Gospel',
        bookId: 'luke',
        chapter: 24,
        verseStart: 28,
        verseEnd: 35,
        mood: 'hope',
        mediaId: 'art-emmaus',
        teaser: 'Emmaus · CCC 1347',
        ccc: [{ paragraph: 1347, title: 'Recognized in the Breaking of the Bread', summary: 'On the road to Emmaus, Christ warms weary hearts through Scripture and reveals Himself in the Eucharist.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P3Z.HTM' }],
        saintQuote: { quote: 'Stay with us, Lord, for our hearts burn with peace when You speak.', author: 'St. Pope John Paul II', title: 'Mane Nobiscum Domine' },
      },
    ],
  ],
  Ordinary: [
    [
      {
        label: 'First Reading',
        bookId: 'sirach',
        chapter: 6,
        verseStart: 14,
        verseEnd: 17,
        mood: 'kindness',
        mediaId: 'vid-olive-light',
        teaser: 'Sirach · CCC 1939',
        ccc: [{ paragraph: 1939, title: 'The Treasure of Faithful Friendship', summary: 'Christian solidarity blossoms through steadfast kindness, loyalty, and spiritual friendship.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P6Q.HTM' }],
        saintQuote: { quote: 'True friendship rooted in God is among the sweetest blessings on earth.', author: 'St. Thomas Aquinas', title: 'Doctor of the Church' },
      },
      {
        label: 'Responsorial Psalm',
        bookId: 'psalms',
        chapter: 23,
        verseStart: 1,
        verseEnd: 6,
        responseRefrain: 'The Lord is my shepherd; there is nothing I shall want.',
        mood: 'peace',
        mediaId: 'vid-flowing-water',
        teaser: 'Psalm 23 · CCC 754',
        ccc: [{ paragraph: 754, title: 'Guided to Still Waters', summary: 'The Good Shepherd walks closely with us, refreshing our souls with mercy and peace.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P27.HTM' }],
        saintQuote: { quote: 'Walk calmly today—the Good Shepherd goes before you.', author: 'St. Francis de Sales', title: 'Doctor of the Church' },
      },
      {
        label: 'Gospel',
        bookId: 'matthew',
        chapter: 5,
        verseStart: 1,
        verseEnd: 12,
        mood: 'kindness',
        mediaId: 'art-sermon-mount',
        teaser: 'Beatitudes · CCC 1716',
        ccc: [{ paragraph: 1716, title: 'The Beatitudes of Jesus', summary: 'Jesus reveals the gentle, merciful path of true happiness and interior freedom.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P5H.HTM' }],
        saintQuote: { quote: 'The Beatitudes are Christ’s own map to lasting joy.', author: 'St. Gregory of Nyssa', title: 'Church Father' },
      },
    ],
    [
      {
        label: 'First Reading',
        bookId: 'wisdom',
        chapter: 11,
        verseStart: 22,
        verseEnd: 26,
        mood: 'kindness',
        mediaId: 'vid-stained-glass',
        teaser: 'Wisdom · CCC 301',
        ccc: [{ paragraph: 301, title: 'Lover of All Life', summary: 'God holds every creature in being solely because He loves it with tender mercy.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P19.HTM' }],
        saintQuote: { quote: 'Every sunrise and every soul is held tenderly in God’s love.', author: 'St. Francis of Assisi', title: 'Patron of Creation' },
      },
      {
        label: 'Responsorial Psalm',
        bookId: 'psalms',
        chapter: 145,
        verseStart: 8,
        verseEnd: 14,
        responseRefrain: 'The Lord is gracious and merciful, slow to anger and of great kindness.',
        mood: 'kindness',
        mediaId: 'vid-golden-rays',
        teaser: 'Psalm 145 · CCC 211',
        ccc: [{ paragraph: 211, title: 'Compassionate to All His Works', summary: 'God lifts up all who are falling and sustains every weary heart with goodness.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P14.HTM' }],
        saintQuote: { quote: 'God’s mercy is always greater than our weakness.', author: 'St. Faustina Kowalska', title: 'Apostle of Divine Mercy' },
      },
      {
        label: 'Gospel',
        bookId: 'john',
        chapter: 15,
        verseStart: 9,
        verseEnd: 17,
        mood: 'joy',
        mediaId: 'art-good-shepherd',
        teaser: 'John 15 · CCC 1823',
        ccc: [{ paragraph: 1823, title: 'So That My Joy May Be in You', summary: 'Abiding in Christ’s friendship fills our daily lives with lasting, generous joy.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P66.HTM' }],
        saintQuote: { quote: 'Spread love everywhere you go; let everyone leave you a little happier.', author: 'St. Teresa of Calcutta', title: 'Witness of Mercy' },
      },
    ],
    [
      {
        label: 'First Reading',
        bookId: 'philippians',
        chapter: 4,
        verseStart: 4,
        verseEnd: 9,
        mood: 'peace',
        mediaId: 'vid-dawn-clouds',
        teaser: 'St. Paul · CCC 2633',
        ccc: [{ paragraph: 2633, title: 'Rejoice in the Lord Always', summary: 'Gratitude and gentle prayer open the door to God’s peace that guards heart and mind.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P99.HTM' }],
        saintQuote: { quote: 'Pray, hope, and don’t worry—God is merciful and listens closely.', author: 'St. Pio of Pietrelcina', title: 'Capuchin Friar' },
      },
      {
        label: 'Responsorial Psalm',
        bookId: 'psalms',
        chapter: 103,
        verseStart: 1,
        verseEnd: 8,
        responseRefrain: 'The Lord is kind and merciful.',
        mood: 'gratitude',
        mediaId: 'vid-olive-light',
        teaser: 'Psalm 103 · CCC 2639',
        ccc: [{ paragraph: 2639, title: 'Crowned with Kindness', summary: 'Blessing the Lord recalls every daily mercy that heals, renews, and uplifts us.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P9B.HTM' }],
        saintQuote: { quote: 'Count God’s mercies at dawn, and peace will accompany you until dusk.', author: 'St. Benedict of Nursia', title: 'Rule of St. Benedict' },
      },
      {
        label: 'Gospel',
        bookId: 'john',
        chapter: 14,
        verseStart: 23,
        verseEnd: 29,
        mood: 'peace',
        mediaId: 'art-cathedral-light',
        teaser: 'John 14 · CCC 2305',
        ccc: [{ paragraph: 2305, title: 'Peace I Leave With You', summary: 'Christ offers a steady interior peace the world cannot take away.', vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__P81.HTM' }],
        saintQuote: { quote: 'Let your heart remain untroubled, anchored in the peace of Christ.', author: 'St. Teresa of Ávila', title: 'Doctor of the Church' },
      },
    ],
  ],
};

function getFixedFeast(
  month: number,
  day: number,
  year: number,
  region: CalendarRegion,
): FeastEntry | null {
  const key = `${month}-${day}`;

  // Philippines Proper Calendar (CBCP)
  if (region === 'philippines') {
    const santoNino = getNthWeekdayOfMonth(year, 0, 0, 3); // 3rd Sunday of January
    if (month === 1 && day === santoNino.getUTCDate()) {
      return {
        title: 'Feast of the Santo Niño',
        rank: 'Feast',
        color: 'white',
        saintNote: 'Beloved Philippine feast celebrating the Holy Child Jesus—source of humble joy, trust, and childlike faith.',
      };
    }
    const penafrancia = getNthWeekdayOfMonth(year, 8, 6, 3); // 3rd Saturday of September
    if (month === 9 && day === penafrancia.getUTCDate()) {
      return {
        title: 'Our Lady of Peñafrancia',
        rank: 'Feast',
        color: 'white',
        saintNote: 'Patroness of Bicol, lovingly honored across the Philippines as Ina—Mother of compassion and hope.',
      };
    }
    if (key === '4-2') {
      return {
        title: 'St. Pedro Calungsod, Martyr',
        rank: 'Memorial',
        color: 'red',
        saintNote: 'Young Filipino catechist and martyr from the Visayas whose joyful fidelity inspires Catholic youth.',
      };
    }
    if (key === '9-28') {
      return {
        title: 'St. Lorenzo Ruiz & Companions, Martyrs',
        rank: 'Memorial',
        color: 'red',
        saintNote: 'First Filipino saint—husband, father, and faithful witness who offered his life with quiet courage.',
      };
    }
    if (key === '12-8') {
      return {
        title: 'Immaculate Conception of the Blessed Virgin Mary',
        rank: 'Solemnity',
        color: 'white',
        saintNote: 'Principal Patroness of the Philippines—celebrating Mary, full of grace and model of radiant kindness.',
      };
    }
  }

  // United States Proper Calendar (USCCB)
  if (region === 'usa') {
    if (key === '1-4') {
      return {
        title: 'St. Elizabeth Ann Seton, Religious',
        rank: 'Memorial',
        color: 'white',
        saintNote: 'First native-born US saint, founder of the Sisters of Charity and pioneer of Catholic education.',
      };
    }
    if (key === '7-14') {
      return {
        title: 'St. Kateri Tekakwitha, Virgin',
        rank: 'Memorial',
        color: 'white',
        saintNote: 'Lily of the Mohawks—radiant witness of gentleness, prayer, and love for creation.',
      };
    }
    if (key === '12-12') {
      return {
        title: 'Our Lady of Guadalupe',
        rank: 'Feast',
        color: 'white',
        saintNote: 'Patroness of the Americas—“Am I not here, I who am your Mother?”',
      };
    }
  }

  // Universal General Roman Calendar highlights
  const universal: Record<string, FeastEntry> = {
    '1-1': {
      title: 'Solemnity of Mary, the Holy Mother of God',
      rank: 'Solemnity',
      color: 'white',
      saintNote: 'World Day of Peace—opening the new year under Mary’s tender blessing.',
    },
    '1-6': {
      title: 'The Epiphany of the Lord',
      rank: 'Solemnity',
      color: 'white',
      saintNote: 'Celebrating Christ revealed as Light to all nations and peoples.',
    },
    '1-24': {
      title: 'St. Francis de Sales, Bishop & Doctor',
      rank: 'Memorial',
      color: 'white',
      saintNote: 'The Gentleman Saint—patron of writers and apostle of patience and kindness.',
    },
    '1-28': {
      title: 'St. Thomas Aquinas, Priest & Doctor',
      rank: 'Memorial',
      color: 'white',
      saintNote: 'Angelic Doctor who united luminous reason with deep Eucharistic devotion.',
    },
    '3-19': {
      title: 'St. Joseph, Spouse of the Blessed Virgin Mary',
      rank: 'Solemnity',
      color: 'white',
      saintNote: 'Silent protector of the Holy Family—model of faithful care, work, and quiet courage.',
    },
    '3-25': {
      title: 'The Annunciation of the Lord',
      rank: 'Solemnity',
      color: 'white',
      saintNote: 'Celebrating Mary’s joyful “Fiat” and the Incarnation of the Word.',
    },
    '4-29': {
      title: 'St. Catherine of Siena, Virgin & Doctor',
      rank: 'Memorial',
      color: 'white',
      saintNote: 'Courageous peacemaker who called every believer to set the world on fire with love.',
    },
    '6-29': {
      title: 'Sts. Peter and Paul, Apostles',
      rank: 'Solemnity',
      color: 'red',
      saintNote: 'Pillars of the Church who carried the Gospel of hope across the nations.',
    },
    '8-15': {
      title: 'The Assumption of the Blessed Virgin Mary',
      rank: 'Solemnity',
      color: 'white',
      saintNote: 'Sign of sure hope and comfort for all pilgrims journeying toward heaven.',
    },
    '8-28': {
      title: 'St. Augustine, Bishop & Doctor',
      rank: 'Memorial',
      color: 'white',
      saintNote: '“Our hearts are restless until they rest in You.”',
    },
    '9-5': {
      title: 'St. Teresa of Calcutta',
      rank: 'Optional Memorial',
      color: 'white',
      saintNote: 'Missionary of Charity who served Christ in the poorest with tender smiles.',
    },
    '10-1': {
      title: 'St. Thérèse of the Child Jesus, Virgin & Doctor',
      rank: 'Memorial',
      color: 'white',
      saintNote: 'Apostle of the Little Way—doing ordinary things with extraordinary love.',
    },
    '10-4': {
      title: 'St. Francis of Assisi',
      rank: 'Memorial',
      color: 'white',
      saintNote: 'Instrument of peace, lover of creation, and joyful servant of the poor.',
    },
    '10-15': {
      title: 'St. Teresa of Ávila, Virgin & Doctor',
      rank: 'Memorial',
      color: 'white',
      saintNote: 'Master of contemplative prayer—“Let nothing disturb you; God alone suffices.”',
    },
    '11-1': {
      title: 'All Saints',
      rank: 'Solemnity',
      color: 'white',
      saintNote: 'Celebrating the joyful cloud of witnesses—known and unknown—shining in God’s light.',
    },
    '12-8': {
      title: 'Immaculate Conception of the Blessed Virgin Mary',
      rank: 'Solemnity',
      color: 'white',
      saintNote: 'Celebrating Mary preserved in grace from the first moment of her conception.',
    },
    '12-25': {
      title: 'The Nativity of the Lord (Christmas)',
      rank: 'Solemnity',
      color: 'white',
      saintNote: 'The Word became flesh and dwelt among us—peace on earth and goodwill to all.',
      readings: CHRISTMAS_OCTAVE_READINGS[25],
    },
    '12-26': {
      title: 'St. Stephen, First Martyr',
      rank: 'Feast',
      color: 'red',
      saintNote: 'First deacon and martyr who forgave with radiant peace.',
    },
    '12-27': {
      title: 'St. John, Apostle and Evangelist',
      rank: 'Feast',
      color: 'white',
      saintNote: 'The Beloved Disciple who taught the Church that “God is love.”',
    },
    '12-28': {
      title: 'The Holy Innocents, Martyrs',
      rank: 'Feast',
      color: 'red',
      saintNote: 'Remembering the smallest ones held forever in God’s tender embrace.',
    },
    '12-29': {
      title: 'Fifth Day within the Octave of Christmas',
      rank: 'Optional Memorial',
      color: 'white',
      saintNote: 'Optional Memorial of St. Thomas Becket, Bishop & Martyr — Simeon welcomes the Christ Child as a Light for every nation.',
      readings: DEC_29_READINGS,
    },
    '12-30': {
      title: 'Sixth Day within the Octave of Christmas',
      rank: 'Feria',
      color: 'white',
      saintNote: 'The prophetess Anna gives thanks and speaks joyfully of the Child Jesus to all awaiting hope.',
      readings: CHRISTMAS_OCTAVE_READINGS[30],
    },
    '12-31': {
      title: 'Seventh Day within the Octave of Christmas',
      rank: 'Optional Memorial',
      color: 'white',
      saintNote: 'Optional Memorial of St. Sylvester I, Pope — closing the year in gratitude for grace upon grace.',
      readings: CHRISTMAS_OCTAVE_READINGS[31],
    },
  };

  return universal[key] ?? null;
}

export function getLiturgicalDay(
  inputDate: Date = new Date(),
  region: CalendarRegion = 'philippines',
): LiturgicalDayInfo {
  // Normalize to local calendar date represented as UTC midnight for clean day arithmetic
  const year = inputDate.getFullYear();
  const month = inputDate.getMonth() + 1; // 1..12
  const day = inputDate.getDate();
  const utcDay = new Date(Date.UTC(year, month - 1, day));
  const dow = utcDay.getUTCDay(); // 0=Sun

  const easter = computeEasterSunday(year);
  const ashWednesday = addDays(easter, -46);
  const palmSunday = addDays(easter, -7);
  const holyThursday = addDays(easter, -3);
  const pentecost = addDays(easter, 49);
  const advent1 = getFirstSundayOfAdvent(year);
  const christmas = new Date(Date.UTC(year, 11, 25));

  // Liturgical year starts on 1st Sunday of Advent
  const liturgicalYear = utcDay >= advent1 ? year + 1 : year;
  const cycleMod = liturgicalYear % 3;
  const sundayCycle: LiturgicalDayInfo['sundayCycle'] =
    cycleMod === 1 ? 'Year A' : cycleMod === 2 ? 'Year B' : 'Year C';
  const weekdayCycle: LiturgicalDayInfo['weekdayCycle'] =
    liturgicalYear % 2 === 1 ? 'Year I' : 'Year II';

  // Determine season & base color
  let season: LiturgicalDayInfo['season'] = 'Ordinary Time';
  let color: LiturgicalColor = 'green';
  let title = dow === 0 ? 'Sunday in Ordinary Time' : 'Weekday in Ordinary Time';
  let rank: LiturgicalDayInfo['rank'] = dow === 0 ? 'Sunday' : 'Feria';
  let subtitle: string | undefined;

  if (utcDay >= christmas || (month === 1 && day <= 12)) {
    season = 'Christmas';
    color = 'white';
    title =
      month === 12 && day >= 26
        ? `Day ${day - 24} within the Octave of Christmas`
        : 'Christmas Time';
    if (month === 12 && day >= 25) {
      subtitle = 'Octave of the Nativity of the Lord';
    }
  } else if (utcDay >= advent1 && utcDay < christmas) {
    season = 'Advent';
    const adventWeek = Math.floor(diffDays(utcDay, advent1) / 7) + 1;
    color = adventWeek === 3 && dow === 0 ? 'rose' : 'violet';
    title =
      dow === 0
        ? adventWeek === 3
          ? 'Third Sunday of Advent (Gaudete Sunday)'
          : `Sunday of Advent · Week ${adventWeek}`
        : `Advent Weekday · Week ${adventWeek}`;
    if (region === 'philippines' && month === 12 && day >= 16 && day <= 24) {
      subtitle = `Simbang Gabi (Misa de Gallo) · Day ${day - 15} of 9`;
    }
  } else if (utcDay >= ashWednesday && utcDay < holyThursday) {
    season = 'Lent';
    const lentDiff = diffDays(utcDay, ashWednesday);
    const lentWeek = Math.max(1, Math.floor((lentDiff - 4) / 7) + 1);
    color = lentWeek === 4 && dow === 0 ? 'rose' : 'violet';
    if (diffDays(utcDay, ashWednesday) === 0) {
      title = 'Ash Wednesday';
    } else if (diffDays(utcDay, palmSunday) === 0) {
      title = 'Palm Sunday of the Passion of the Lord';
      color = 'red';
    } else {
      title =
        dow === 0
          ? lentWeek === 4
            ? 'Fourth Sunday of Lent (Laetare Sunday)'
            : `Sunday of Lent · Week ${lentWeek}`
          : `Lenten Weekday · Week ${lentWeek}`;
    }
  } else if (utcDay >= holyThursday && utcDay < easter) {
    season = 'Paschal Triduum';
    const d = diffDays(utcDay, easter);
    color = d === -2 ? 'red' : 'white';
    title =
      d === -3
        ? 'Holy Thursday'
        : d === -2
          ? 'Good Friday'
          : 'Holy Saturday';
    rank = 'Solemnity';
  } else if (utcDay >= easter && utcDay <= pentecost) {
    season = 'Easter';
    const easterDiff = diffDays(utcDay, easter);
    if (easterDiff === 0) {
      title = 'Easter Sunday of the Resurrection of the Lord';
      rank = 'Solemnity';
      color = 'white';
    } else if (easterDiff === 49) {
      title = 'Pentecost Sunday';
      rank = 'Solemnity';
      color = 'red';
    } else {
      const eWeek = Math.floor(easterDiff / 7) + 1;
      title =
        dow === 0
          ? `Sunday of Easter · Week ${eWeek}`
          : `Easter Weekday · Week ${eWeek}`;
      color = 'white';
    }
  } else {
    season = 'Ordinary Time';
    color = 'green';
    const dayOfYear = diffDays(utcDay, new Date(Date.UTC(year, 0, 1)));
    const ordWeek = Math.max(1, Math.min(34, Math.floor(dayOfYear / 7)));
    title =
      dow === 0
        ? `Sunday in Ordinary Time · Week ${ordWeek}`
        : `Weekday in Ordinary Time · Week ${ordWeek}`;
  }

  const feast = getFixedFeast(month, day, year, region);
  let saintNote =
    season === 'Christmas'
      ? 'Rejoice in the Emmanuel—God with us—bringing quiet peace and light into ordinary life.'
      : season === 'Advent'
        ? 'Walk in watchful hope and gentle kindness as we prepare room for Christ.'
        : season === 'Easter'
          ? 'Christ is risen—let Easter joy and mercy brighten every conversation today.'
          : 'In Ordinary Time, grace sanctifies the small moments of kindness, work, and gratitude.';

  let readings: MassReadingRef[] | undefined;

  if (feast) {
    title = feast.title;
    rank = feast.rank;
    color = feast.color;
    saintNote = feast.saintNote;
    readings = feast.readings;
  }

  if (!readings) {
    const seasonKey =
      season === 'Advent'
        ? 'Advent'
        : season === 'Christmas'
          ? 'Christmas'
          : season === 'Lent' || season === 'Paschal Triduum'
            ? 'Lent'
            : season === 'Easter'
              ? 'Easter'
              : 'Ordinary';
    const pool = SEASONAL_WEEKDAY_SETS[seasonKey] ?? SEASONAL_WEEKDAY_SETS.Ordinary;
    const dayIndex = (month * 31 + day) % pool.length;
    readings = pool[dayIndex];
  }

  return {
    dateISO: toISODate(utcDay),
    region,
    season,
    color,
    rank,
    title,
    subtitle,
    saintNote,
    sundayCycle,
    weekdayCycle,
    readings,
  };
}
