function escXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function makeProductSvg({ bg, accent, title, subtitle, angle, motif }) {
  const safeTitle = escXml(title);
  const safeSubtitle = escXml(subtitle);
  const safeAngle = escXml(angle.toUpperCase());
  const shapes = {
    scarf: `
      <path d="M96 90 C130 65, 200 65, 224 100 C244 130, 232 215, 214 295 L164 295 C172 220, 178 160, 150 150 C122 140, 114 215, 118 310 L74 310 C66 225, 68 115, 96 90 Z" fill="${accent}" opacity="0.9"/>
      <path d="M112 105 C140 88, 186 90, 204 114" fill="none" stroke="#F4F2EC" stroke-width="2" opacity="0.6"/>
      <line x1="78" y1="310" x2="78" y2="332" stroke="${accent}" stroke-width="2.5"/>
      <line x1="90" y1="310" x2="90" y2="334" stroke="${accent}" stroke-width="2.5"/>
      <line x1="102" y1="310" x2="102" y2="332" stroke="${accent}" stroke-width="2.5"/>
      <line x1="114" y1="310" x2="114" y2="334" stroke="${accent}" stroke-width="2.5"/>
    `,
    camera: `
      <rect x="66" y="128" width="168" height="148" rx="18" fill="#FBF9F4" stroke="${accent}" stroke-width="2.5"/>
      <rect x="84" y="146" width="38" height="22" rx="5" fill="${accent}" opacity="0.22"/>
      <circle cx="156" cy="206" r="46" fill="none" stroke="${accent}" stroke-width="3"/>
      <circle cx="156" cy="206" r="30" fill="${accent}" opacity="0.88"/>
      <circle cx="146" cy="196" r="8" fill="#FBF9F4" opacity="0.45"/>
      <circle cx="204" cy="156" r="7" fill="#8C2633"/>
    `,
    perfume: `
      <rect x="128" y="88" width="44" height="32" rx="4" fill="${accent}"/>
      <rect x="138" y="120" width="24" height="16" fill="#B9B2A4"/>
      <rect x="90" y="136" width="120" height="164" rx="14" fill="#FBF9F4" stroke="${accent}" stroke-width="2"/>
      <rect x="106" y="176" width="88" height="72" rx="2" fill="none" stroke="${accent}" stroke-width="1.2"/>
      <text x="150" y="210" text-anchor="middle" font-family="Georgia, serif" font-size="13" fill="${accent}">HIVER</text>
      <text x="150" y="228" text-anchor="middle" font-family="sans-serif" font-size="8" letter-spacing="2" fill="#7B8781">EAU DE PARFUM</text>
    `,
    mug: `
      <path d="M88 148 L194 148 L184 282 C183 292, 175 298, 164 298 L118 298 C107 298, 99 292, 98 282 Z" fill="#FBF9F4" stroke="${accent}" stroke-width="2.5"/>
      <path d="M193 168 C224 168, 228 228, 189 234" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round"/>
      <path d="M122 122 C118 106, 132 98, 128 82" fill="none" stroke="${accent}" stroke-width="1.6" opacity="0.45" stroke-linecap="round"/>
      <path d="M150 118 C146 102, 160 94, 156 78" fill="none" stroke="${accent}" stroke-width="1.6" opacity="0.45" stroke-linecap="round"/>
    `,
    headphones: `
      <path d="M84 210 C84 128, 216 128, 216 210" fill="none" stroke="${accent}" stroke-width="10" stroke-linecap="round"/>
      <rect x="68" y="198" width="28" height="68" rx="14" fill="${accent}"/>
      <rect x="204" y="198" width="28" height="68" rx="14" fill="${accent}"/>
      <rect x="92" y="206" width="10" height="52" rx="5" fill="#D6D1C6"/>
      <rect x="198" y="206" width="10" height="52" rx="5" fill="#D6D1C6"/>
    `,
    spa: `
      <rect x="92" y="168" width="116" height="122" rx="8" fill="#FBF9F4" stroke="${accent}" stroke-width="2"/>
      <ellipse cx="150" cy="168" rx="58" ry="12" fill="#EAE6DC" stroke="${accent}" stroke-width="2"/>
      <path d="M150 132 C158 144, 156 158, 150 162 C144 158, 142 144, 150 132 Z" fill="#8C2633"/>
      <line x1="112" y1="224" x2="188" y2="224" stroke="${accent}" stroke-width="1"/>
      <text x="150" y="244" text-anchor="middle" font-family="Georgia, serif" font-size="11" fill="${accent}">CEDAR &amp; SNOW</text>
    `
  };

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400">
      <rect width="300" height="400" fill="${bg}"/>
      <rect x="16" y="16" width="268" height="368" fill="none" stroke="#14231D" stroke-opacity="0.1" stroke-width="1"/>
      <text x="272" y="42" text-anchor="end" font-family="sans-serif" font-size="9" letter-spacing="1.6" fill="#14231D" opacity="0.45">${safeAngle}</text>
      ${shapes[motif] || shapes.scarf}
      <text x="28" y="352" font-family="Georgia, serif" font-size="18" fill="#14231D">${safeTitle}</text>
      <text x="28" y="370" font-family="sans-serif" font-size="10.5" fill="#5B6964">${safeSubtitle}</text>
    </svg>
  `.trim();

  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

export const DEFAULT_WISHLIST_STATE = {
  meta: {
    title: 'Виш лист <em>ко дню рождения</em>',
    subtitle:
      'Выбирайте подарок к празднику, бронируйте в один клик — так точно ничего не повторится. Когда подарок уже куплен или заказан, отметьте его оплаченным.',
    accentColor: '#dec8b4',
    adminClaimed: false,
    adminSecretHash: '',
    updatedAt: Date.now()
  },
  items: [
    {
      id: 'item-scarf-01',
      title: 'Кашемировый широкий шарф молочного оттенка',
      price: 4890,
      brand: '12 Storeez / WB',
      category: 'Одежда и обувь',
      priority: 'dream',
      url: 'https://www.wildberries.ru/',
      note: 'Мягкий, без жёсткой бахромы. Подойдёт молочный, экрю или светло-серый.',
      images: [
        makeProductSvg({
          bg: '#F4EDE6',
          accent: '#8C6A4E',
          title: 'Кашемировый шарф',
          subtitle: 'Фото 1 · Нежный латте',
          angle: 'Ракурс 01 / 02',
          motif: 'scarf'
        }),
        makeProductSvg({
          bg: '#EDE4DB',
          accent: '#6E5038',
          title: 'Кашемировый шарф',
          subtitle: 'Фото 2 · Тёплый каштан',
          angle: 'Ракурс 02 / 02',
          motif: 'scarf'
        })
      ],
      status: 'available',
      bookedBy: '',
      paidBy: '',
      createdAt: 1733800006000
    },
    {
      id: 'item-instax-02',
      title: 'Фотоаппарат мгновенной печати Instax Mini 12 + картриджи',
      price: 11490,
      brand: 'Fujifilm · Ozon / WB',
      category: 'Техника',
      priority: 'high',
      url: 'https://www.wildberries.ru/',
      note: 'Цвет белый мел (Clay White) или нежно-голубой. Будет здорово с пачкой плёнки.',
      images: [
        makeProductSvg({
          bg: '#E6ECEF',
          accent: '#3A606E',
          title: 'Instax Mini 12',
          subtitle: 'Clay White · корпус',
          angle: 'Ракурс 01 / 02',
          motif: 'camera'
        }),
        makeProductSvg({
          bg: '#EFECE6',
          accent: '#14231D',
          title: 'Instax Mini 12',
          subtitle: 'Объектив и вспышка',
          angle: 'Ракурс 02 / 02',
          motif: 'camera'
        })
      ],
      status: 'available',
      bookedBy: '',
      paidBy: '',
      createdAt: 1733800005000
    },
    {
      id: 'item-perfume-03',
      title: 'Парфюмерная вода с нотами кедра, ванили и морозного воздуха 50 мл',
      price: 7600,
      brand: 'Золотое Яблоко',
      category: 'Красота и уход',
      priority: 'high',
      url: 'https://goldapple.ru/',
      note: 'Люблю тёплые древесно-пряные зимние ароматы без приторности.',
      images: [
        makeProductSvg({
          bg: '#F5EFE9',
          accent: '#8C6A4E',
          title: 'Зимний парфюм',
          subtitle: '50 мл · Флакон',
          angle: 'Ракурс 01 / 02',
          motif: 'perfume'
        }),
        makeProductSvg({
          bg: '#ECE9E2',
          accent: '#1F4033',
          title: 'Зимний парфюм',
          subtitle: 'Упаковка и состав',
          angle: 'Ракурс 02 / 02',
          motif: 'perfume'
        })
      ],
      status: 'available',
      bookedBy: '',
      paidBy: '',
      createdAt: 1733800004000
    },
    {
      id: 'item-mug-04',
      title: 'Керамическая кружка ручной работы для какао 380 мл',
      price: 1350,
      brand: 'Мастерская / WB',
      category: 'Дом и уют',
      priority: 'normal',
      url: 'https://www.wildberries.ru/',
      note: 'Удобная широкая ручка, матовая глазурь с крапинками.',
      images: [
        makeProductSvg({
          bg: '#EAE6DC',
          accent: '#1F4033',
          title: 'Кружка керамика',
          subtitle: '380 мл · Матовая глазурь',
          angle: 'Ракурс 01 / 02',
          motif: 'mug'
        }),
        makeProductSvg({
          bg: '#E8ECEE',
          accent: '#3A606E',
          title: 'Кружка керамика',
          subtitle: 'Деталь ручки',
          angle: 'Ракурс 02 / 02',
          motif: 'mug'
        })
      ],
      status: 'available',
      bookedBy: '',
      paidBy: '',
      createdAt: 1733800003000
    },
    {
      id: 'item-audio-05',
      title: 'Полноразмерные беспроводные наушники с шумоподавлением',
      price: 17900,
      brand: 'Sony / Marshall',
      category: 'Техника',
      priority: 'dream',
      url: 'https://www.wildberries.ru/',
      note: 'В серебристом или кремовом цвете для зимних прогулок и работы.',
      images: [
        makeProductSvg({
          bg: '#E7E9EA',
          accent: '#14231D',
          title: 'Беспроводные наушники',
          subtitle: 'С шумоподавлением ANC',
          angle: 'Ракурс 01 / 02',
          motif: 'headphones'
        }),
        makeProductSvg({
          bg: '#EFECE6',
          accent: '#3A606E',
          title: 'Беспроводные наушники',
          subtitle: 'Складной кейс в комплекте',
          angle: 'Ракурс 02 / 02',
          motif: 'headphones'
        })
      ],
      status: 'available',
      bookedBy: '',
      paidBy: '',
      createdAt: 1733800002000
    },
    {
      id: 'item-candle-06',
      title: 'Ароматическая соевая свеча «Кедр и снег» с деревянным фитилём',
      price: 2100,
      brand: 'Local Brand / WB',
      category: 'Дом и уют',
      priority: 'normal',
      url: 'https://www.wildberries.ru/',
      note: 'Чтобы потрескивала при горении, как маленький камин.',
      images: [
        makeProductSvg({
          bg: '#EDEAE3',
          accent: '#1F4033',
          title: 'Свеча Cedar & Snow',
          subtitle: 'Деревянный фитиль · 250 г',
          angle: 'Ракурс 01 / 02',
          motif: 'spa'
        }),
        makeProductSvg({
          bg: '#F1E8E8',
          accent: '#8C2633',
          title: 'Свеча Cedar & Snow',
          subtitle: 'Подарочная коробка',
          angle: 'Ракурс 02 / 02',
          motif: 'spa'
        })
      ],
      status: 'available',
      bookedBy: '',
      paidBy: '',
      createdAt: 1733800001000
    }
  ]
};
