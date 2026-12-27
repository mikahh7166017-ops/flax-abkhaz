```react
import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Droplets,
  ShoppingBag,
  Truck,
  User,
  LogOut,
  LogIn,
  UserPlus,
  CheckCircle,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  MessageCircle,
  Plus,
  Trash2,
  Edit3,
  Shield,
  Package,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  X,
  Heart,
  Star,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';

// ========================== КОНСТАНТЫ И КОНФИГ ==========================
const ADMIN_EMAIL = 'mika.hh@mail.ru';
const DELIVERY_FEE = 500;
const WAREHOUSE_CITIES = ['Гагра', 'Гудаута', 'Сухум'];
const TIME_SLOTS = [
  '10:00 – 12:00',
  '12:00 – 14:00',
  '14:00 – 16:00',
  '16:00 – 18:00',
  '18:00 – 19:00',
];

const SEGMENT_META = {
  budget: {
    key: 'budget',
    title: 'Бюджетный уход',
    subtitle: 'Базовый, эффективный и доступный',
    badge: 'Выгодно',
    gradient: 'from-[#f9e7ed] to-[#f4d4df]',
  },
  medium: {
    key: 'medium',
    title: 'Средний сегмент',
    subtitle: 'Оптимальный баланс активов и комфорта',
    badge: 'Хит выбора',
    gradient: 'from-[#f7e1ea] to-[#ecc8d8]',
  },
  premium: {
    key: 'premium',
    title: 'Премиум уход',
    subtitle: 'Профессиональные формулы косметологии',
    badge: 'Максимум',
    gradient: 'from-[#f3d8e4] to-[#e4b8cb]',
  },
};

const STORAGE_KEYS = {
  users: 'flax_abkhaz_users_v3',
  catalog: 'flax_abkhaz_catalog_v3',
  orders: 'flax_abkhaz_orders_v3',
  currentUserId: 'flax_abkhaz_session_v3',
  quizDraft: 'flax_abkhaz_quiz_draft_v3',
};

// ========================== БЕЗОПАСНЫЕ УТИЛИТЫ ==========================
function safeReadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch {
    return fallback;
  }
}

function safeWriteJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Игнорируем переполнение или запрет storage в приватном режиме
  }
}

function generateId(prefix = 'id') {
  return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);

}


function resolveRole(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (clean === ADMIN_EMAIL) return 'admin';
  if (clean.includes('@flax')) return 'cosmetologist';
  return 'client';
}

function buildTelHref(phone) {
  const cleaned = String(phone || '').replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : '#';
}

function buildWhatsappHref(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('8')) {
    digits = '7' + digits.slice(1);
  }
  return digits ? `https://wa.me/${digits}` : '#';
}

function formatPrice(val) {
  const num = Number(val);
  return Number.isFinite(num) ? num.toLocaleString('ru-RU') : '0';
}

// ========================== 20 ВОПРОСОВ КВИЗА ==========================
const QUIZ_QUESTIONS = [
  {
    id: 1,
    question: 'Как ваша кожа ощущается через 2 часа после умывания без крема?',
    options: [
      { label: 'Стянутая, сухая, хочется сразу нанести крем', tag: 'dry' },
      { label: 'Комфортная, без блеска и сухости', tag: 'normal' },
      { label: 'Блестит Т-зона (лоб, нос, подбородок)', tag: 'combo' },
      { label: 'Жирный блеск почти на всём лице', tag: 'oily' },
    ],
  },
  {
    id: 2,
    question: 'Как часто появляются высыпания или воспаления?',
    options: [
      { label: 'Почти никогда', tag: 'normal' },
      { label: 'Иногда перед циклом или от стресса', tag: 'combo' },
      { label: 'Регулярно в Т-зоне или на подбородке', tag: 'acne' },
      { label: 'Часто, бывают болезненные элементы', tag: 'acne' },
    ],
  },
  {
    id: 3,
    question: 'Бывает ли шелушение кожи?',
    options: [
      { label: 'Да, часто на щеках и крыльях носа', tag: 'dry' },
      { label: 'Редко, в основном зимой', tag: 'normal' },
      { label: 'Почти не бывает', tag: 'oily' },
      { label: 'Только после агрессивных средств', tag: 'sensitive' },
    ],
  },
  {
    id: 4,
    question: 'Насколько заметны поры на лице?',
    options: [
      { label: 'Почти не видны', tag: 'dry' },
      { label: 'Умеренные в центре лица', tag: 'combo' },
      { label: 'Расширенные в Т-зоне', tag: 'oily' },
      { label: 'Расширенные и быстро забиваются', tag: 'acne' },
    ],
  },
  {
    id: 5,
    question: 'Как кожа реагирует на новую косметику, ветер или холод?',
    options: [
      { label: 'Краснеет, щиплет или зудит', tag: 'sensitive' },
      { label: 'Иногда реагирует лёгким покраснением', tag: 'sensitive' },
      { label: 'Реагирует спокойно', tag: 'normal' },
      { label: 'Быстро начинает жирниться', tag: 'oily' },
    ],
  },
  {
    id: 6,
    question: 'Ваш возрастной диапазон?',
    options: [
      { label: 'До 22 лет', tag: 'young' },
      { label: '23 – 30 лет', tag: 'normal' },
      { label: '31 – 40 лет', tag: 'antiage' },
      { label: '41+ лет', tag: 'antiage' },
    ],
  },
  {
    id: 7,
    question: 'Есть ли пигментные пятна или следы постакне?',
    options: [
      { label: 'Нет, тон ровный', tag: 'normal' },
      { label: 'Есть свежие следы после высыпаний', tag: 'pigment' },
      { label: 'Есть пигментация от солнца', tag: 'pigment' },
      { label: 'Тусклый и неровный тон лица', tag: 'pigment' },
    ],
  },
  {
    id: 8,
    question: 'Замечаете ли вы первые морщинки или потерю упругости?',
    options: [
      { label: 'Нет, кожа упругая', tag: 'young' },
      { label: 'Мимические у глаз/лба', tag: 'antiage' },
      { label: 'Есть заломы и сухость', tag: 'antiage' },
      { label: 'Хочется лифтинг-эффект и плотность', tag: 'antiage' },
    ],
  },
  {
    id: 9,
    question: 'Чем вы сейчас умываетесь?',
    options: [
      { label: 'Только водой', tag: 'dry' },
      { label: 'Мягкой пенкой или гелем', tag: 'normal' },
      { label: 'Мылом или скрабом', tag: 'sensitive' },
      { label: 'Кислотным / очищающим гелем', tag: 'oily' },
    ],
  },
  {
    id: 10,
    question: 'Используете ли вы тоник или тонер после умывания?',
    options: [
      { label: 'Да, каждый день', tag: 'normal' },
      { label: 'Иногда, когда вспомню', tag: 'dry' },
      { label: 'Нет, не использую', tag: 'dry' },
      { label: 'Использую, но кожа от него сохнет', tag: 'sensitive' },
    ],
  },
  {
    id: 11,
    question: 'Пользуетесь ли вы сыворотками?',
    options: [
      { label: 'Да, регулярно', tag: 'normal' },
      { label: 'Пробовала, но не поняла эффект', tag: 'dry' },
      { label: 'Нет, только крем', tag: 'dry' },
      { label: 'Не пользуюсь ничем', tag: 'dry' },
    ],
  },
  {
    id: 12,
    question: 'Как часто вы используете крем с SPF?',
    options: [
      { label: 'Каждый день круглый год', tag: 'normal' },
      { label: 'Только летом / на пляже', tag: 'pigment' },
      { label: 'Почти никогда', tag: 'pigment' },
      { label: 'Не люблю SPF, они жирные', tag: 'oily' },
    ],
  },
  {
    id: 13,
    question: 'Как кожа переносит жару и влажный климат?',
    options: [
      { label: 'Сильно блестит и появляются высыпания', tag: 'oily' },
      { label: 'Комфортно, без особых изменений', tag: 'normal' },
      { label: 'Краснеет от солнца и жары', tag: 'sensitive' },
      { label: 'Всё равно чувствуется сухость', tag: 'dry' },
    ],
  },
  {
    id: 14,
    question: 'Бывают ли чёрные точки или закрытые комедоны?',
    options: [
      { label: 'Да, много на носу и подбородке', tag: 'acne' },
      { label: 'Немного на носу', tag: 'combo' },
      { label: 'Почти нет', tag: 'dry' },
      { label: 'Редко', tag: 'normal' },
    ],
  },
  {
    id: 15,
    question: 'Как выглядит макияж к концу дня?',
    options: [
      { label: 'Плывёт и блестит в Т-зоне', tag: 'oily' },
      { label: 'Подчёркивает шелушения', tag: 'dry' },
      { label: 'Держится хорошо', tag: 'normal' },
      { label: 'Почти не пользуюсь тоном', tag: 'normal' },
    ],
  },
  {
    id: 16,
    question: 'Бывает ли ощущение жжения или покраснения вокруг крыльев носа/щёк?',
    options: [
      { label: 'Да, часто (чувствительная кожа)', tag: 'sensitive' },
      { label: 'Только зимой', tag: 'dry' },
      { label: 'Нет', tag: 'normal' },
      { label: 'Только после кислот', tag: 'sensitive' },
    ],
  },
  {
    id: 17,
    question: 'Сколько шагов в уходе вам комфортно делать утром и вечером?',
    options: [
      { label: 'Минимум: 2–3 средства', tag: 'normal' },
      { label: 'Оптимально: 3–4 средства', tag: 'normal' },
      { label: 'Готова к полному уходу (4–5 шагов)', tag: 'antiage' },
      { label: 'Главное — быстрый результат', tag: 'acne' },
    ],
  },
  {
    id: 18,
    question: 'Какая текстура крема вам нравится больше всего?',
    options: [
      { label: 'Лёгкий гель-флюид', tag: 'oily' },
      { label: 'Нежный универсальный крем', tag: 'combo' },
      { label: 'Плотный питательный крем', tag: 'dry' },
      { label: 'Успокаивающий крем-бальзам', tag: 'sensitive' },
    ],
  },
  {
    id: 19,
    question: 'Есть ли аллергия на эфирные масла, отдушки или кислоты?',
    options: [
      { label: 'Нет, всё хорошо', tag: 'normal' },
      { label: 'Да, на отдушки/эфиры', tag: 'sensitive' },
      { label: 'Плохо переношу высокие кислоты', tag: 'sensitive' },
      { label: 'Не знаю, кожа чувствительная', tag: 'sensitive' },
    ],
  },
  {
    id: 20,
    question: 'Какая главная цель вашего нового ухода?',
    options: [
      { label: 'Глубокое увлажнение и сияние', tag: 'dry' },
      { label: 'Чистые поры и контроль блеска', tag: 'oily' },
      { label: 'Убрать воспаления и успокоить кожу', tag: 'acne' },
      { label: 'Лифтинг, упругость и ровный тон', tag: 'antiage' },
    ],
  },
];

// ========================== СТАРТОВЫЙ КАТАЛОГ ==========================
const INITIAL_CATALOG = [
  // БЮДЖЕТНЫЙ
  {
    id: 'p_b1',
    segment: 'budget',
    category: 'Очищение',
    name: 'Мягкая увлажняющая пенка Aqua Pure 150 мл',
    price: 650,
    warehouse: 'Сухум',
    isActive: true,
  },
  {
    id: 'p_b2',
    segment: 'budget',
    category: 'Тонер',
    name: 'Успокаивающий тонер с центеллой 200 мл',
    price: 750,
    warehouse: 'Гагра',
    isActive: true,
  },
  {
    id: 'p_b3',
    segment: 'budget',
    category: 'Сыворотка',
    name: 'Сыворотка Ниацинамид 5% + Цинк 30 мл',
    price: 900,
    warehouse: 'Гудаута',
    isActive: true,
  },
  {
    id: 'p_b4',
    segment: 'budget',
    category: 'Крем',
    name: 'Базовый крем-гель с гиалуроновой кислотой 50 мл',
    price: 850,
    warehouse: 'Сухум',
    isActive: true,
  },

  // СРЕДНИЙ
  {
    id: 'p_m1',
    segment: 'medium',
    category: 'Очищение',
    name: 'Энзимная гель-пенка Gentle Glow 150 мл',
    price: 1200,
    warehouse: 'Гагра',
    isActive: true,
  },
  {
    id: 'p_m2',
    segment: 'medium',
    category: 'Тонер',
    name: 'Восстанавливающий тонер с керамидами 180 мл',
    price: 1350,
    warehouse: 'Сухум',
    isActive: true,
  },
  {
    id: 'p_m3',
    segment: 'medium',
    category: 'Сыворотка',
    name: 'Сыворотка с пептидами и пантенолом 30 мл',
    price: 1800,
    warehouse: 'Гудаута',
    isActive: true,
  },
  {
    id: 'p_m4',
    segment: 'medium',
    category: 'Крем',
    name: 'Увлажняющий крем Barrier Comfort 50 мл',
    price: 1650,
    warehouse: 'Сухум',
    isActive: true,
  },

  // ПРЕМИУМ
  {
    id: 'p_p1',
    segment: 'premium',
    category: 'Очищение',
    name: 'Люкс-мусс Velvet Detox Clinical 150 мл',
    price: 2400,
    warehouse: 'Сухум',
    isActive: true,
  },
  {
    id: 'p_p2',
    segment: 'premium',
    category: 'Тонер',
    name: 'Эссенция-тонер с лизатами и коллагеном 150 мл',
    price: 2800,
    warehouse: 'Гагра',
    isActive: true,
  },
  {
    id: 'p_p3',
    segment: 'premium',
    category: 'Сыворотка',
    name: 'Ампульная сыворотка Pro-Peptide Lift 30 мл',
    price: 3900,
    warehouse: 'Гудаута',
    isActive: true,
  },
  {
    id: 'p_p4',
    segment: 'premium',
    category: 'Крем',
    name: 'Крем-флюид Royal Silk Recovery 50 мл',
    price: 3600,
    warehouse: 'Сухум',
    isActive: true,
  },
];

// ========================== ДЕМО-ЗАКАЗ ==========================
const INITIAL_ORDERS = [
  {
    id: 'ord_demo_1',
    userId: 'demo_client_1',
    clientName: 'Амина Агрба',
    phone: '+79409123456',
    whatsapp: '+79409123456',
    address: 'г. Сухум, ул. Аиааира, д. 42, кв. 7',
    deliveryTime: '14:00 – 16:00',
    comment: 'Позвоните за 15 минут до приезда',
    segment: 'medium',
    segmentTitle: 'Средний сегмент',
    items: [
      { id: 'p_m1', category: 'Очищение', name: 'Энзимная гель-пенка Gentle Glow 150 мл', price: 1200, warehouse: 'Гагра' },
      { id: 'p_m2', category: 'Тонер', name: 'Восстанавливающий тонер с керамидами 180 мл', price: 1350, warehouse: 'Сухум' },
      { id: 'p_m3', category: 'Сыворотка', name: 'Сыворотка с пептидами и пантенолом 30 мл', price: 1800, warehouse: 'Гудаута' },
      { id: 'p_m4', category: 'Крем', name: 'Увлажняющий крем Barrier Comfort 50 мл', price: 1650, warehouse: 'Сухум' },
    ],
    kitTotal: 6000,
    deliveryFee: DELIVERY_FEE,
    grandTotal: 6500,
    status: 'pending_review',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    feedback: null,
  },
];

// ========================== АНАЛИЗ ПРОФИЛЯ КОЖИ ==========================
function analyzeSkinAnswers(answersMap) {
  const counts = {
    dry: 0,
    normal: 0,
    combo: 0,
    oily: 0,
    sensitive: 0,
    acne: 0,
    pigment: 0,
    antiage: 0,
  };

  Object.values(answersMap || {}).forEach((tag) => {
    if (tag && Object.prototype.hasOwnProperty.call(counts, tag)) {
      counts[tag] += 1;
    }
  });

  let skinType = 'Комбинированная кожа';
  const typeScore = [
    { label: 'Сухая кожа', score: counts.dry },
    { label: 'Жирная кожа', score: counts.oily },
    { label: 'Комбинированная кожа', score: counts.combo },
    { label: 'Нормальная кожа', score: counts.normal },
  ].sort((a, b) => b.score - a.score);

  if (typeScore[0] && typeScore[0].score > 0) {
    skinType = typeScore[0].label;
  }

  const concerns = [];
  if (counts.sensitive >= 2) concerns.push('Чувствительность и реактивность');
  if (counts.acne >= 2) concerns.push('Высыпания и расширенные поры');
  if (counts.pigment >= 2) concerns.push('Неровный тон / пигментация');
  if (counts.antiage >= 2) concerns.push('Возрастные изменения и упругость');
  if (concerns.length === 0) concerns.push('Поддержание увлажнения и защитного барьера');

  return {
    skinType,
    concerns,
    analyzedAt: new Date().toISOString(),
  };
}

// ========================== ERROR BOUNDARY ==========================
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Непредвиденная ошибка интерфейса',
    };
  }

  componentDidCatch(error) {
    // Ошибка перехвачена границей ErrorBoundary
    console.error('FlaxAbkhaz ErrorBoundary:', error);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-[#fdf2f6] via-[#f8eaf2] to-[#f4e4eb]">
          <div className="max-w-md w-full bg-white/80 backdrop-blur-2xl border border-white rounded-3xl p-8 text-center shadow-2xl space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#fce7ee] text-[#b44c6c] flex items-center justify-center">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-[#3d232e]">
              Произошла ошибка
            </h2>
            <p className="text-sm text-[#735260] break-words">
              {this.state.message}
            </p>
            <button
              onClick={this.handleReset}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#d88aa4] to-[#b85f7f] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg hover:opacity-95 transition"
            >
              <RotateCcw className="w-4 h-4" />
              Перезагрузить приложение
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ========================== СТИЛИ LIQUID GLASS 3D ==========================
function GlassStyles() {
  return (
    <style>{`
      .flax-bg {
        background:
          radial-gradient(circle at 12% 18%, rgba(255, 224, 236, 0.92), transparent 45%),
          radial-gradient(circle at 88% 12%, rgba(235, 221, 248, 0.85), transparent 42%),
          radial-gradient(circle at 75% 82%, rgba(252, 232, 214, 0.8), transparent 46%),
          linear-gradient(145deg, #fff5f8 0%, #f6ebf4 48%, #f8f0ea 100%);
      }

      .orb {
        position: fixed;
        border-radius: 9999px;
        filter: blur(2px);
        pointer-events: none;
        z-index: 0;
        opacity: 0.72;
        animation: floatOrb 12s ease-in-out infinite;
      }

      .orb-1 {
        width: 300px; height: 300px; top: -70px; left: -80px;
        background: radial-gradient(circle at 30% 30%, #ffffff, #f8c6d8 52%, #e8a2bb 100%);
        box-shadow: inset -18px -18px 40px rgba(190, 95, 130, 0.25), 0 30px 60px rgba(215, 130, 160, 0.25);
      }

      .orb-2 {
        width: 240px; height: 240px; top: 14%; right: -60px;
        background: radial-gradient(circle at 35% 30%, #ffffff, #e4d4f7 55%, #cbb0ea 100%);
        box-shadow: inset -14px -14px 36px rgba(130, 100, 180, 0.2), 0 24px 50px rgba(160, 120, 200, 0.22);
        animation-delay: -3s;
      }

      .orb-3 {
        width: 280px; height: 280px; bottom: -90px; left: 16%;
        background: radial-gradient(circle at 30% 25%, #ffffff, #fde2d4 52%, #f1bfa6 100%);
        box-shadow: inset -16px -16px 38px rgba(190, 125, 95, 0.18), 0 28px 56px rgba(220, 160, 130, 0.2);
        animation-delay: -6s;
      }

      .orb-4 {
        width: 170px; height: 170px; bottom: 18%; right: 8%;
        background: radial-gradient(circle at 32% 28%, #ffffff, #ffd6e6 55%, #eb9ab9 100%);
        box-shadow: inset -10px -10px 26px rgba(185, 80, 120, 0.2), 0 20px 44px rgba(220, 120, 155, 0.22);
        animation-delay: -9s;
      }

      @keyframes floatOrb {
        0%, 100% { transform: translateY(0px) translateX(0px) scale(1); }
        50% { transform: translateY(-20px) translateX(12px) scale(1.04); }
      }

      .glass-card {
        background: linear-gradient(135deg, rgba(255, 255, 255, 0.72), rgba(255, 255, 255, 0.42));
        backdrop-filter: blur(26px);
        -webkit-backdrop-filter: blur(26px);
        border: 1px solid rgba(255, 255, 255, 0.85);
        box-shadow:
          0 20px 50px rgba(140, 75, 102, 0.12),
          inset 0 1px 0 rgba(255, 255, 255, 0.95);
      }

      .glass-pill {
        background: rgba(255, 255, 255, 0.58);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        border: 1px solid rgba(255, 255, 255, 0.82);
        box-shadow: 0 8px 20px rgba(140, 75, 102, 0.08);
      }

      .glass-input {
        background: rgba(255, 255, 255, 0.68);
        border: 1px solid rgba(255, 255, 255, 0.9);
        box-shadow: inset 0 2px 6px rgba(155, 95, 118, 0.06);
        color: #3d232e;
        outline: none;
        transition: all 0.2s ease;
      }

      .glass-input:focus {
        background: rgba(255, 255, 255, 0.9);
        border-color: #d489a3;
        box-shadow: 0 0 0 3px rgba(212, 137, 163, 0.22);
      }

      .btn-rosegold {
        background: linear-gradient(135deg, #e7a3b8 0%, #c86d8c 55%, #b15475 100%);
        color: #ffffff;
        border: 1px solid rgba(255, 255, 255, 0.45);
        box-shadow:
          0 12px 26px rgba(177, 84, 117, 0.32),
          inset 0 1px 1px rgba(255, 255, 255, 0.6);
        transition: transform 0.16s ease, box-shadow 0.2s ease, filter 0.2s ease;
      }

      .btn-rosegold:hover {
        filter: brightness(1.04);
        box-shadow:
          0 16px 30px rgba(177, 84, 117, 0.4),
          inset 0 1px 1px rgba(255, 255, 255, 0.75);
      }

      .btn-rosegold:active {
        transform: scale(0.97);
      }
    `}</style>
  );
}

// ========================== ГЛАВНЫЙ КОМПОНЕНТ ==========================
function FlaxAbkhazMain() {
  const [users, setUsers] = useState(() => {
    const saved = safeReadJSON(STORAGE_KEYS.users, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [catalog, setCatalog] = useState(() => {
    const saved = safeReadJSON(STORAGE_KEYS.catalog, null);
    return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_CATALOG;
  });

  const [orders, setOrders] = useState(() => {
    const saved = safeReadJSON(STORAGE_KEYS.orders, null);
    return Array.isArray(saved) ? saved : INITIAL_ORDERS;
  });

  const [currentUserId, setCurrentUserId] = useState(() => {
    const saved = safeReadJSON(STORAGE_KEYS.currentUserId, null);
    return typeof saved === 'string' ? saved : null;
  });

  const [quizDraft, setQuizDraft] = useState(() => {
    const saved = safeReadJSON(STORAGE_KEYS.quizDraft, { step: 0, answers: {} });
    if (!saved || typeof saved !== 'object') return { step: 0, answers: {} };
    return {
      step: typeof saved.step === 'number' ? saved.step : 0,
      answers: saved.answers && typeof saved.answers === 'object' ? saved.answers : {},
    };
  });

  // Навигация клиента: home | auth | quiz | results | cabinet
  const [clientView, setClientView] = useState('home');
  const [authMode, setAuthMode] = useState('login'); // login | register
  const [redirectAfterAuth, setRedirectAfterAuth] = useState(null); // 'quiz' | null

  // Модалка доставки
  const [selectedSegmentForOrder, setSelectedSegmentForOrder] = useState(null);
  const [toast, setToast] = useState('');

  // Синхронизация с localStorage
  useEffect(() => safeWriteJSON(STORAGE_KEYS.users, users), [users]);
  useEffect(() => safeWriteJSON(STORAGE_KEYS.catalog, catalog), [catalog]);
  useEffect(() => safeWriteJSON(STORAGE_KEYS.orders, orders), [orders]);
  useEffect(() => safeWriteJSON(STORAGE_KEYS.currentUserId, currentUserId), [currentUserId]);
  useEffect(() => safeWriteJSON(STORAGE_KEYS.quizDraft, quizDraft), [quizDraft]);

  const currentUser = useMemo(() => {
    if (!currentUserId) return null;
    return users.find((u) => u.id === currentUserId) || null;
  }, [users, currentUserId]);

  const showToast = (msg) => {
    setToast(msg);
    window.clearTimeout(window.__flaxToastTimer);
    window.__flaxToastTimer = window.setTimeout(() => setToast(''), 3600);
  };

  // ==================== ОБРАБОТЧИКИ АВТОРИЗАЦИИ ====================
  const handleStartQuizGuard = () => {
    if (!currentUser) {
      setRedirectAfterAuth('quiz');
      setAuthMode('register');
      setClientView('auth');
      showToast('Сначала зарегистрируйтесь или войдите, чтобы пройти тест.');
      return;
    }
    setClientView('quiz');
  };

  const handleLogin = (identifier, password) => {
    const cleanId = String(identifier || '').trim().toLowerCase();
    const digitsOnly = String(identifier || '').replace(/\D/g, '');
    if (!cleanId || !password) {
      return { ok: false, error: 'Введите email или телефон и пароль.' };
    }

    const found = users.find((u) => {
      const emailMatch = String(u.email || '').toLowerCase() === cleanId;
      const phoneDigits = String(u.phone || '').replace(/\D/g, '');
      const phoneMatch = digitsOnly.length >= 6 && phoneDigits === digitsOnly;
      return emailMatch || phoneMatch;
    });

    if (!found) {
      return { ok: false, error: 'Пользователь не найден. Перейдите во вкладку «Регистрация».' };
    }
    if (found.password !== password) {
      return { ok: false, error: 'Неверный пароль.' };
    }

    setCurrentUserId(found.id);
    if (found.role === 'client') {
      if (redirectAfterAuth === 'quiz') {
        setRedirectAfterAuth(null);
        setClientView('quiz');
      } else {
        setClientView('cabinet');
      }
    }
    showToast(`С возвращением, ${found.name}!`);
    return { ok: true };
  };

  const handleRegister = ({ name, phone, whatsapp, email, password }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').trim();
    const cleanName = String(name || '').trim();
    const cleanWa = String(whatsapp || cleanPhone).trim();

    if (!cleanName || !cleanPhone || !cleanEmail || !password) {
      return { ok: false, error: 'Пожалуйста, заполните все обязательные поля.' };
    }
    if (password.length < 4) {
      return { ok: false, error: 'Пароль должен быть не короче 4 символов.' };
    }
    const exists = users.some(
      (u) => String(u.email || '').toLowerCase() === cleanEmail
    );
    if (exists) {
      return { ok: false, error: 'Этот email уже зарегистрирован. Перейдите во вкладку «Вход».' };
    }

    const role = resolveRole(cleanEmail);
    const newUser = {
      id: generateId('uid'),
      name: cleanName,
      phone: cleanPhone,
      whatsapp: cleanWa,
      email: cleanEmail,
      password,
      role,
      skinProfile: null,
      createdAt: new Date().toISOString(),
    };

    setUsers((prev) => [...prev, newUser]);
    setCurrentUserId(newUser.id);

    if (role === 'client') {
      if (redirectAfterAuth === 'quiz') {
        setRedirectAfterAuth(null);
        setClientView('quiz');
      } else {
        setClientView('home');
      }
    }
    showToast(
      role === 'admin'
        ? 'Добро пожаловать в кабинет администратора и доставщика!'
        : role === 'cosmetologist'
          ? 'Добро пожаловать в кабинет косметолога!'
          : 'Регистрация прошла успешно!'
    );
    return { ok: true };
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setClientView('home');
    setAuthMode('login');
    setRedirectAfterAuth(null);
    showToast('Вы вышли из аккаунта.');
  };

  // ==================== ОБРАБОТЧИКИ КВИЗА И ЗАКАЗОВ ====================
  const handleCompleteQuiz = (answersMap) => {
    const profile = analyzeSkinAnswers(answersMap);
    if (currentUser) {
      setUsers((prev) =>
        prev.map((u) => (u.id === currentUser.id ? { ...u, skinProfile: profile } : u))
      );
    }
    setQuizDraft({ step: 0, answers: {} });
    setClientView('results');
    showToast('Анализ готов! Подобрали 3 варианта ухода.');
  };

  const handleCreateOrder = ({ segmentKey, address, phone, whatsapp, deliveryTime, comment }) => {
    if (!currentUser) return;
    const segmentItems = catalog.filter(
      (item) => item.segment === segmentKey && item.isActive !== false
    );
    const kitTotal = segmentItems.reduce((sum, item) => sum + (Number(item.price) || 0), 0);

    const newOrder = {
      id: generateId('ord'),
      userId: currentUser.id,
      clientName: currentUser.name,
      phone: phone.trim(),
      whatsapp: whatsapp.trim(),
      address: address.trim(),
      deliveryTime,
      comment: comment.trim(),
      segment: segmentKey,
      segmentTitle: SEGMENT_META[segmentKey]?.title || 'Набор ухода',
      items: segmentItems.map((it) => ({
        id: it.id,
        category: it.category,
        name: it.name,
        price: Number(it.price) || 0,
        warehouse: it.warehouse || 'Сухум',
      })),
      kitTotal,
      deliveryFee: DELIVERY_FEE,
      grandTotal: kitTotal + DELIVERY_FEE,
      status: 'pending_review',
      createdAt: new Date().toISOString(),
      feedback: null,
    };

    setOrders((prev) => [newOrder, ...prev]);
    setSelectedSegmentForOrder(null);
    setClientView('cabinet');
    showToast('Заказ оформлен! Ожидайте одобрения доставки.');
  };

  const handleSaveFeedback = (orderId, result, note) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              feedback: {
                result,
                note: String(note || '').trim(),
                updatedAt: new Date().toISOString(),
              },
            }
          : o
      )
    );
    showToast('Отчёт об эффекте сохранён в вашем кабинете!');
  };

  // ==================== ОБРАБОТЧИКИ ДОСТАВЩИКА (МИХАИЛ) ====================
  const handleUpdateOrderStatus = (orderId, nextStatus) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: nextStatus,
              approvedAt: nextStatus === 'approved_for_delivery' ? new Date().toISOString() : o.approvedAt,
            }
          : o
      )
    );
    showToast(
      nextStatus === 'approved_for_delivery'
        ? 'Доставка одобрена! Клиент видит уведомление.'
        : 'Заказ отмечен как доставленный.'
    );
  };

  // ==================== ОБРАБОТЧИКИ КОСМЕТОЛОГА ====================
  const handleSaveCatalogItem = (item) => {
    const cleanItem = {
      id: item.id || generateId('prod'),
      segment: item.segment || 'budget',
      category: String(item.category || 'Средство').trim(),
      name: String(item.name || '').trim(),
      price: Number(item.price) || 0,
      warehouse: WAREHOUSE_CITIES.includes(item.warehouse) ? item.warehouse : 'Сухум',
      isActive: item.isActive !== false,
    };

    setCatalog((prev) => {
      const exists = prev.some((c) => c.id === cleanItem.id);
      if (exists) {
        return prev.map((c) => (c.id === cleanItem.id ? cleanItem : c));
      }
      return [cleanItem, ...prev];
    });
    showToast(item.id ? 'Товар обновлён!' : 'Новый товар добавлен в каталог!');
  };

  const handleToggleCatalogActive = (itemId) => {
    setCatalog((prev) =>
      prev.map((c) =>
        c.id === itemId ? { ...c, isActive: c.isActive === false } : c
      )
    );
    showToast('Статус видимости товара изменён.');
  };

  // Изолированные заказы текущего клиента
  const myOrders = useMemo(() => {
    if (!currentUser || currentUser.role !== 'client') return [];
    return orders.filter((o) => o.userId === currentUser.id);
  }, [orders, currentUser]);

  return (
    <div className="min-h-screen flax-bg relative overflow-x-hidden text-[#3d232e] font-sans">
      <GlassStyles />

      {/* 3D плавающие сферы на фоне */}
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />
      <div className="orb orb-4" />

      {/* Уведомление-тост */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl glass-card text-xs sm:text-sm font-semibold text-[#3d232e] flex items-center gap-2 shadow-xl max-w-[92vw]">
          <Sparkles className="w-4 h-4 text-[#c86d8c] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Основной контейнер */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-6">
        {/* ШАПКА */}
        <header className="glass-card rounded-[1.75rem] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <button
            onClick={() => {
              if (!currentUser || currentUser.role === 'client') {
                setClientView('home');
              }
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#f6cad8] to-[#c86d8c] flex items-center justify-center text-white shadow-md shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm sm:text-base leading-tight tracking-tight">
                Flax Abkhaz
              </div>
              <div className="text-[10px] sm:text-[11px] text-[#8c6171] font-medium">
                @flax_abkhaz1 • Подбор ухода
              </div>
            </div>
          </button>

          <nav className="flex items-center gap-2">
            {/* Навигация для клиента и гостя */}
            {(!currentUser || currentUser.role === 'client') && (
              <>
                <button
                  onClick={handleStartQuizGuard}
                  className={`px-3 sm:px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition ${
                    clientView === 'quiz'
                      ? 'btn-rosegold'
                      : 'glass-pill text-[#5b3846] hover:bg-white/80'
                  }`}
                >
                  <Droplets className="w-4 h-4" />
                  <span className="hidden sm:inline">Пройти тест</span>
                  <span className="sm:hidden">Тест</span>
                </button>

                {currentUser ? (
                  <button
                    onClick={() => setClientView('cabinet')}
                    className={`px-3 sm:px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition ${
                      clientView === 'cabinet'
                        ? 'btn-rosegold'
                        : 'glass-pill text-[#5b3846] hover:bg-white/80'
                    }`}
                  >
                    <User className="w-4 h-4" />
                    <span className="hidden sm:inline">Кабинет</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setRedirectAfterAuth(null);
                      setAuthMode('login');
                      setClientView('auth');
                    }}
                    className="btn-rosegold px-3.5 sm:px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-1.5"
                  >
                    <LogIn className="w-4 h-4" />
                    Войти
                  </button>
                )}
              </>
            )}

            {/* Кнопка выхода для любого вошедшего */}
            {currentUser && (
              <button
                onClick={handleLogout}
                title="Выйти"
                className="glass-pill px-3 py-2 rounded-2xl text-xs font-semibold text-[#7d4f61] hover:bg-white/80 flex items-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Выйти</span>
              </button>
            )}
          </nav>
        </header>

        {/* РОЛЬ 1: АДМИНИСТРАТОР И ДОСТАВЩИК (МИХАИЛ) */}
        {currentUser?.role === 'admin' && (
          <CourierAdminView
            user={currentUser}
            orders={orders}
            onUpdateStatus={handleUpdateOrderStatus}
          />
        )}

        {/* РОЛЬ 2: КОСМЕТОЛОГ */}
        {currentUser?.role === 'cosmetologist' && (
          <CosmetologistView
            user={currentUser}
            catalog={catalog}
            orders={orders}
            onSaveItem={handleSaveCatalogItem}
            onToggleActive={handleToggleCatalogActive}
          />
        )}

        {/* РОЛЬ 3: КЛИЕНТ ИЛИ ГОСТЬ */}
        {(!currentUser || currentUser.role === 'client') && (
          <>
            {clientView === 'home' && (
              <HomeView
                hasProfile={Boolean(currentUser?.skinProfile)}
                onStartQuiz={handleStartQuizGuard}
                onOpenResults={() => setClientView('results')}
                onOpenAuth={() => {
                  setRedirectAfterAuth(null);
                  setAuthMode('login');
                  setClientView(currentUser ? 'cabinet' : 'auth');
                }}
              />
            )}

            {clientView === 'auth' && (
              <AuthView
                mode={authMode}
                setMode={setAuthMode}
                redirectReason={redirectAfterAuth}
                onLogin={handleLogin}
                onRegister={handleRegister}
                onCancel={() => {
                  setRedirectAfterAuth(null);
                  setClientView('home');
                }}
              />
            )}

            {clientView === 'quiz' && (
              <QuizView
                draft={quizDraft}
                setDraft={setQuizDraft}
                onComplete={handleCompleteQuiz}
                onCancel={() => setClientView('home')}
              />
            )}

            {clientView === 'results' && (
              <ResultsView
                skinProfile={currentUser?.skinProfile}
                catalog={catalog}
                onRetakeQuiz={handleStartQuizGuard}
                onSelectSegment={(segKey) => {
                  if (!currentUser) {
                    setAuthMode('register');
                    setClientView('auth');
                    showToast('Зарегистрируйтесь, чтобы оформить доставку.');
                    return;
                  }
                  setSelectedSegmentForOrder(segKey);
                }}
              />
            )}

            {clientView === 'cabinet' && currentUser && (
              <ClientCabinetView
                user={currentUser}
                orders={myOrders}
                onStartQuiz={handleStartQuizGuard}
                onOpenResults={() => setClientView('results')}
                onSaveFeedback={handleSaveFeedback}
              />
            )}
          </>
        )}
      </div>

      {/* МОДАЛКА ОФОРМЛЕНИЯ ДОСТАВКИ */}
      {selectedSegmentForOrder && currentUser && (
        <DeliveryModal
          user={currentUser}
          segmentKey={selectedSegmentForOrder}
          catalog={catalog}
          onClose={() => setSelectedSegmentForOrder(null)}
          onSubmit={handleCreateOrder}
        />
      )}
    </div>
  );
}

// ========================== 1. ГЛАВНАЯ (LANDING) ==========================
function HomeView({ hasProfile, onStartQuiz, onOpenResults, onOpenAuth }) {
  return (
    <div className="space-y-6">
      <div className="glass-card rounded-[2.2rem] p-6 sm:p-10 md:p-12 text-center space-y-6">
        <div className="inline-flex items-center gap-2 glass-pill px-4 py-1.5 rounded-full text-xs font-semibold text-[#9a4665]">
          <Sparkles className="w-3.5 h-3.5" />
          Персональный подбор ухода за кожей лица
        </div>

        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#3d232e] max-w-2xl mx-auto leading-tight">
          Идеальный уход для вашей кожи за 3 минуты
        </h1>

        <p className="text-sm sm:text-base text-[#745160] max-w-xl mx-auto leading-relaxed">
          Ответьте на 20 простых вопросов — мы определим тип и потребности кожи и
          сразу предложим 3 готовых набора: <strong>Бюджетный</strong>,{' '}
          <strong>Средний</strong> и <strong>Премиум</strong>.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={onStartQuiz}
            className="btn-rosegold w-full sm:w-auto px-8 py-4 rounded-2xl text-sm sm:text-base font-semibold flex items-center justify-center gap-2"
          >
            Пройти тест (20 вопросов)
            <ArrowRight className="w-4 h-4" />
          </button>

          {hasProfile ? (
            <button
              onClick={onOpenResults}
              className="glass-pill w-full sm:w-auto px-6 py-4 rounded-2xl text-sm font-semibold text-[#5b3846] hover:bg-white/80"
            >
              Мои рекомендации
            </button>
          ) : (
            <button
              onClick={onOpenAuth}
              className="glass-pill w-full sm:w-auto px-6 py-4 rounded-2xl text-sm font-semibold text-[#5b3846] hover:bg-white/80"
            >
              Войти в личный кабинет
            </button>
          )}
        </div>
      </div>

      {/* 3 карточки преимуществ */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card rounded-[1.75rem] p-5 space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-[#fce6ee] text-[#b45374] flex items-center justify-center">
            <Droplets className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base">Умный разбор кожи</h3>
          <p className="text-xs sm:text-sm text-[#745160]">
            20 вопросов по текущему уходу, реакции на климат и целям — точный подбор активов.
          </p>
        </div>

        <div className="glass-card rounded-[1.75rem] p-5 space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-[#f1e6fa] text-[#8055a8] flex items-center justify-center">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base">3 ценовых сегмента</h3>
          <p className="text-xs sm:text-sm text-[#745160]">
            Выбирайте комфортный бюджет: доступный, средний или профессиональный премиум-уход.
          </p>
        </div>

        <div className="glass-card rounded-[1.75rem] p-5 space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-[#fdeee4] text-[#b06d48] flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base">Доставка каждую пятницу</h3>
          <p className="text-xs sm:text-sm text-[#745160]">
            Стоимость доставки 500 ₽ с 10:00 до 19:00. Отслеживание статуса прямо в личном кабинете.
          </p>
        </div>
      </div>
    </div>
  );
}

// ========================== 2. ВХОД И РЕГИСТРАЦИЯ ==========================
function AuthView({ mode, setMode, redirectReason, onLogin, onRegister, onCancel }) {
  const [loginForm, setLoginForm] = useState({ identifier: '', password: '' });
  const [regForm, setRegForm] = useState({
    name: '',
    phone: '',
    whatsapp: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setError('');
    const res = onLogin(loginForm.identifier, loginForm.password);
    if (!res.ok) setError(res.error);
  };

  const handleRegSubmit = (e) => {
    e.preventDefault();
    setError('');
    const res = onRegister(regForm);
    if (!res.ok) setError(res.error);
  };

  return (
    <div className="max-w-md mx-auto glass-card rounded-[2rem] p-6 sm:p-8 space-y-5">
      {redirectReason === 'quiz' && (
        <div className="rounded-2xl bg-[#fff0f5] border border-[#f2b8ca] px-4 py-3 text-xs font-semibold text-[#8f3858] flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0 text-[#c86d8c]" />
          Чтобы пройти тест из 20 вопросов, сначала зарегистрируйтесь или войдите в аккаунт.
        </div>
      )}

      {/* Переключатель Вход / Регистрация */}
      <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-white/55 border border-white/85">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setError('');
          }}
          className={`py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition ${
            mode === 'login' ? 'btn-rosegold' : 'text-[#6d4856]'
          }`}
        >
          <LogIn className="w-4 h-4" />
          Вход
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError('');
          }}
          className={`py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition ${
            mode === 'register' ? 'btn-rosegold' : 'text-[#6d4856]'
          }`}
        >
          <UserPlus className="w-4 h-4" />
          Регистрация
        </button>
      </div>

      {error && (
        <div className="rounded-2xl bg-[#fff1f2] border border-[#fecdd3] px-4 py-2.5 text-xs font-semibold text-[#be123c] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {mode === 'login' ? (
        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#6e4656]">
              Email или номер телефона
            </label>
            <input
              type="text"
              required
              placeholder="example@mail.ru или +7940..."
              value={loginForm.identifier}
              onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
              className="glass-input w-full px-4 py-3 rounded-2xl text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#6e4656]">Пароль</label>
            <input
              type="password"
              required
              placeholder="Введите пароль"
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              className="glass-input w-full px-4 py-3 rounded-2xl text-sm"
            />
          </div>

          <button
            type="submit"
            className="btn-rosegold w-full py-3.5 rounded-2xl text-sm font-semibold"
          >
            Войти
          </button>
        </form>
      ) : (
        <form onSubmit={handleRegSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6e4656]">Имя и фамилия</label>
            <input
              type="text"
              required
              placeholder="Например, Диана"
              value={regForm.name}
              onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
              className="glass-input w-full px-4 py-2.5 rounded-2xl text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#6e4656]">Телефон</label>
              <input
                type="tel"
                required
                placeholder="+7 940 ..."
                value={regForm.phone}
                onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                className="glass-input w-full px-4 py-2.5 rounded-2xl text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#6e4656]">WhatsApp</label>
              <input
                type="tel"
                placeholder="Если отличается"
                value={regForm.whatsapp}
                onChange={(e) => setRegForm({ ...regForm, whatsapp: e.target.value })}
                className="glass-input w-full px-4 py-2.5 rounded-2xl text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6e4656]">Email</label>
            <input
              type="email"
              required
              placeholder="you@mail.ru"
              value={regForm.email}
              onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
              className="glass-input w-full px-4 py-2.5 rounded-2xl text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6e4656]">Пароль</label>
            <input
              type="password"
              required
              placeholder="Придумайте пароль"
              value={regForm.password}
              onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
              className="glass-input w-full px-4 py-2.5 rounded-2xl text-sm"
            />
          </div>

          <button
            type="submit"
            className="btn-rosegold w-full py-3.5 rounded-2xl text-sm font-semibold mt-1"
          >
            Создать аккаунт
          </button>
        </form>
      )}

      <button
        type="button"
        onClick={onCancel}
        className="w-full text-center text-xs text-[#7d5a68] hover:text-[#3d232e] pt-1"
      >
        Вернуться на главную
      </button>
    </div>
  );
}

// ========================== 3. КВИЗ 20 ВОПРОСОВ ==========================
function QuizView({ draft, setDraft, onComplete, onCancel }) {
  const step = Math.min(Math.max(draft.step || 0, 0), QUIZ_QUESTIONS.length - 1);
  const currentQ = QUIZ_QUESTIONS[step];
  const progress = Math.round(((step + 1) / QUIZ_QUESTIONS.length) * 100);
  const selectedTag = draft.answers?.[currentQ.id] || null;

  const handleSelectOption = (tag) => {
    const nextAnswers = { ...(draft.answers || {}), [currentQ.id]: tag };
    if (step < QUIZ_QUESTIONS.length - 1) {
      setDraft({ step: step + 1, answers: nextAnswers });
    } else {
      onComplete(nextAnswers);
    }
  };

  return (
    <div className="max-w-2xl mx-auto glass-card rounded-[2rem] p-6 sm:p-8 space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-[#8c6171]">
          <span>
            Вопрос {step + 1} из {QUIZ_QUESTIONS.length}
          </span>
          <span>{progress}%</span>
        </div>
        <div className="w-full h-2.5 bg-white/60 rounded-full overflow-hidden border border-white/80">
          <div
            className="h-full bg-gradient-to-r from-[#eba8bc] to-[#c26183] rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <h2 className="text-xl sm:text-2xl font-bold text-[#3d232e] leading-snug">
        {currentQ.question}
      </h2>

      <div className="space-y-2.5">
        {currentQ.options.map((opt, idx) => {
          const isSelected = selectedTag === opt.tag;
          return (
            <button
              key={idx}
              onClick={() => handleSelectOption(opt.tag)}
              className={`w-full text-left px-4 sm:px-5 py-3.5 rounded-2xl text-sm font-medium transition flex items-center justify-between gap-3 ${
                isSelected
                  ? 'btn-rosegold'
                  : 'glass-pill text-[#3d232e] hover:bg-white/85'
              }`}
            >
              <span>{opt.label}</span>
              <ChevronRight className="w-4 h-4 shrink-0 opacity-70" />
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-2">
        <button
          onClick={() => {
            if (step > 0) {
              setDraft({ ...draft, step: step - 1 });
            } else {
              onCancel();
            }
          }}
          className="glass-pill px-4 py-2.5 rounded-xl text-xs font-semibold text-[#5b3846] flex items-center gap-1"
        >
          <ChevronLeft className="w-4 h-4" />
          {step > 0 ? 'Назад' : 'На главную'}
        </button>

        <span className="text-[11px] text-[#8c6171]">
          Прогресс сохраняется автоматически
        </span>
      </div>
    </div>
  );
}

// ========================== 4. РЕЗУЛЬТАТЫ (3 СЕГМЕНТА, БЕЗ СКЛАДОВ) ==========================
function ResultsView({ skinProfile, catalog, onRetakeQuiz, onSelectSegment }) {
  const segments = ['budget', 'medium', 'premium'];

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#a0526d]">
            <Sparkles className="w-4 h-4" />
            Ваш результат анализа кожи
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#3d232e]">
            {skinProfile?.skinType || 'Подбор ухода для вас'}
          </h2>
          {Array.isArray(skinProfile?.concerns) && (
            <div className="flex flex-wrap gap-2 pt-1">
              {skinProfile.concerns.map((c, idx) => (
                <span
                  key={idx}
                  className="glass-pill px-3 py-1 rounded-full text-xs font-semibold text-[#7d4459]"
                >
                  {c}
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={onRetakeQuiz}
          className="glass-pill px-4 py-2.5 rounded-2xl text-xs font-semibold text-[#5b3846] hover:bg-white/85 shrink-0 flex items-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          Пройти тест заново
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {segments.map((segKey) => {
          const meta = SEGMENT_META[segKey];
          const items = catalog.filter(
            (item) => item.segment === segKey && item.isActive !== false
          );
          const total = items.reduce((sum, it) => sum + (Number(it.price) || 0), 0);

          return (
            <div
              key={segKey}
              className="glass-card rounded-[2rem] p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-[#3d232e]">{meta.title}</h3>
                    <p className="text-xs text-[#7d5a68]">{meta.subtitle}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#fce6ee] text-[#9e4262] shrink-0">
                    {meta.badge}
                  </span>
                </div>

                {/* Список средств БЕЗ показа города склада */}
                <div className="space-y-2">
                  {items.length === 0 ? (
                    <div className="text-xs text-[#8c6171] py-4 text-center">
                      Косметолог скоро добавит товары в этот сегмент.
                    </div>
                  ) : (
                    items.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white/65 border border-white/85 rounded-2xl px-3.5 py-2.5 flex items-start justify-between gap-2"
                      >
                        <div>
                          <div className="text-[10px] font-bold uppercase text-[#a0526d]">
                            {item.category}
                          </div>
                          <div className="text-xs font-semibold text-[#3d232e]">
                            {item.name}
                          </div>
                        </div>
                        <div className="text-xs font-bold text-[#5b3846] whitespace-nowrap">
                          {formatPrice(item.price)} ₽
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-white/75">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-[#7d5a68]">Стоимость набора</span>
                  <span className="text-xl font-bold text-[#3d232e]">
                    {formatPrice(total)} ₽
                  </span>
                </div>

                <button
                  disabled={items.length === 0}
                  onClick={() => onSelectSegment(segKey)}
                  className="btn-rosegold w-full py-3.5 rounded-2xl text-sm font-semibold disabled:opacity-50"
                >
                  Выбрать и оформить доставку
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ========================== 5. МОДАЛКА ДОСТАВКИ ==========================
function DeliveryModal({ user, segmentKey, catalog, onClose, onSubmit }) {
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState(user.phone || '');
  const [whatsapp, setWhatsapp] = useState(user.whatsapp || user.phone || '');
  const [deliveryTime, setDeliveryTime] = useState(TIME_SLOTS[1]);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const items = catalog.filter((i) => i.segment === segmentKey && i.isActive !== false);
  const kitTotal = items.reduce((sum, i) => sum + (Number(i.price) || 0), 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitting || !address.trim() || !phone.trim()) return;
    setSubmitting(true);
    onSubmit({ segmentKey, address, phone, whatsapp, deliveryTime, comment });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3d232e]/30 backdrop-blur-md">
      <div className="glass-card rounded-[2rem] w-full max-w-lg max-h-[92vh] overflow-y-auto p-6 sm:p-7 space-y-5 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 glass-pill w-9 h-9 rounded-full flex items-center justify-center text-[#5b3846]"
        >
          <X className="w-4 h-4" />
        </button>

        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#a0526d]">
            Оформление доставки
          </div>
          <h3 className="text-xl font-bold text-[#3d232e] mt-1">
            {SEGMENT_META[segmentKey]?.title}
          </h3>
        </div>

        {/* Выделенное уведомление о доставке по пятницам */}
        <div className="rounded-2xl bg-[#fff0f5] border border-[#f2b8ca] px-4 py-3 text-xs sm:text-sm font-semibold text-[#8f3858] flex items-center gap-2.5">
          <Truck className="w-5 h-5 shrink-0 text-[#c86d8c]" />
          <span>Доставка осуществляется каждую пятницу. Стоимость доставки — 500 рублей.</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6e4656]">Адрес доставки</label>
            <input
              type="text"
              required
              placeholder="Город, улица, дом, квартира"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="glass-input w-full px-4 py-3 rounded-2xl text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#6e4656]">Телефон</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="glass-input w-full px-4 py-2.5 rounded-2xl text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#6e4656]">Номер WhatsApp</label>
              <input
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="glass-input w-full px-4 py-2.5 rounded-2xl text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6e4656]">
              Удобное время доставки в пятницу (10:00 – 19:00)
            </label>
            <select
              value={deliveryTime}
              onChange={(e) => setDeliveryTime(e.target.value)}
              className="glass-input w-full px-4 py-2.5 rounded-2xl text-sm font-medium"
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  Пятница, {slot}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6e4656]">
              Комментарий (необязательно)
            </label>
            <input
              type="text"
              placeholder="Подъезд, ориентир, пожелания"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="glass-input w-full px-4 py-2.5 rounded-2xl text-sm"
            />
          </div>

          <div className="bg-white/60 border border-white/85 rounded-2xl p-4 space-y-1.5 text-xs sm:text-sm">
            <div className="flex justify-between">
              <span className="text-[#7d5a68]">Набор косметики</span>
              <span className="font-semibold">{formatPrice(kitTotal)} ₽</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7d5a68]">Доставка (пятница)</span>
              <span className="font-semibold">{formatPrice(DELIVERY_FEE)} ₽</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-white/80 text-base font-bold">
              <span>Итого к оплате</span>
              <span>{formatPrice(kitTotal + DELIVERY_FEE)} ₽</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-rosegold w-full py-3.5 rounded-2xl text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? 'Отправляем заявку...' : 'Подтвердить заказ'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ========================== 6. ЛИЧНЫЙ КАБИНЕТ КЛИЕНТА ==========================
function ClientCabinetView({ user, orders, onStartQuiz, onOpenResults, onSaveFeedback }) {
  const [noteDrafts, setNoteDrafts] = useState({});

  const statusConfig = {
    pending_review: {
      label: 'Ожидает подтверждения',
      className: 'bg-[#fff7ed] text-[#c2410c]',
      icon: Clock,
    },
    approved_for_delivery: {
      label: 'Доставка одобрена, ожидайте — вам позвонит курьер',
      className: 'bg-[#ecfdf5] text-[#047857]',
      icon: CheckCircle2,
    },
    delivered: {
      label: 'Доставлено',
      className: 'bg-[#f5f3ff] text-[#6d28d9]',
      icon: CheckCircle,
    },
  };

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#a0526d]">
            Личный кабинет клиента
          </div>
          <h2 className="text-2xl font-bold text-[#3d232e] mt-1">{user.name}</h2>
          <p className="text-xs text-[#7d5a68] mt-1">
            ID: {user.id} • {user.phone} • {user.email}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={onStartQuiz}
            className="btn-rosegold px-4 py-2.5 rounded-2xl text-xs font-semibold"
          >
            Пройти тест
          </button>
          {user.skinProfile && (
            <button
              onClick={onOpenResults}
              className="glass-pill px-4 py-2.5 rounded-2xl text-xs font-semibold text-[#5b3846]"
            >
              Мои 3 набора
            </button>
          )}
        </div>
      </div>

      <h3 className="font-bold text-lg text-[#3d232e] px-1">
        Мои заказы и отчёты ({orders.length})
      </h3>

      {orders.length === 0 ? (
        <div className="glass-card rounded-[2rem] p-10 text-center space-y-3">
          <Package className="w-10 h-10 mx-auto text-[#c86d8c] opacity-70" />
          <p className="text-sm text-[#745160]">
            У вас пока нет заказов. Пройдите тест из 20 вопросов, чтобы подобрать свой уход.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const st = statusConfig[order.status] || statusConfig.pending_review;
            const StatusIcon = st.icon;

            return (
              <div key={order.id} className="glass-card rounded-[1.75rem] p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/75">
                  <div>
                    <div className="font-bold text-base">{order.segmentTitle}</div>
                    <div className="text-xs text-[#7d5a68]">
                      {new Date(order.createdAt).toLocaleString('ru-RU')} • Пятница, {order.deliveryTime}
                    </div>
                  </div>
                  <div className="font-bold text-lg">
                    {formatPrice(order.grandTotal)} ₽
                  </div>
                </div>

                {/* Статус доставки */}
                <div className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-semibold ${st.className}`}>
                  <StatusIcon className="w-4 h-4 shrink-0" />
                  <span>{st.label}</span>
                </div>

                {/* Отчёт об эффективности */}
                <div className="bg-white/60 border border-white/85 rounded-2xl p-4 space-y-3">
                  <div className="text-xs font-bold text-[#6e4656] flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-[#c86d8c]" />
                    Отчёт: помог ли вам этот уход?
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {[
                      { val: 'helped', label: 'Помогло' },
                      { val: 'partial', label: 'Частично' },
                      { val: 'not_fit', label: 'Не подошло' },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        onClick={() => onSaveFeedback(order.id, opt.val, noteDrafts[order.id] || order.feedback?.note || '')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                          order.feedback?.result === opt.val
                            ? 'btn-rosegold'
                            : 'glass-pill text-[#5b3846] hover:bg-white/85'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    placeholder="Короткий комментарий (например: кожа стала мягче)"
                    value={noteDrafts[order.id] ?? order.feedback?.note ?? ''}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                    }
                    className="glass-input w-full px-3.5 py-2 rounded-xl text-xs"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ========================== 7. КАБИНЕТ КОСМЕТОЛОГА (2 ВКЛАДКИ) ==========================
function CosmetologistView({ user, catalog, orders, onSaveItem, onToggleActive }) {
  const [activeTab, setActiveTab] = useState('catalog'); // catalog | orders
  const [editingItem, setEditingItem] = useState(null);

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#a0526d] flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" />
            Кабинет косметолога • {user.name}
          </div>
          <h2 className="text-2xl font-bold text-[#3d232e] mt-1">
            {activeTab === 'catalog' ? 'Каталог товаров и склады' : 'Заказы клиентов'}
          </h2>
          <p className="text-xs sm:text-sm text-[#745160] mt-1">
            {activeTab === 'catalog'
              ? 'Добавляйте и редактируйте средства с отметкой склада (Гагра / Гудаута / Сухум).'
              : 'Отображаются контакты, состав и только сумма заказа (без доставки 500 ₽).'}
          </p>
        </div>

        <div className="flex gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('catalog')}
            className={`px-4 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-1.5 ${
              activeTab === 'catalog' ? 'btn-rosegold' : 'glass-pill text-[#5b3846]'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            Каталог
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-1.5 ${
              activeTab === 'orders' ? 'btn-rosegold' : 'glass-pill text-[#5b3846]'
            }`}
          >
            <Package className="w-4 h-4" />
            Заказы ({orders.length})
          </button>
        </div>
      </div>

      {activeTab === 'orders' ? (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="glass-card rounded-[2rem] p-10 text-center text-sm text-[#745160]">
              Заказов пока нет.
            </div>
          ) : (
            orders.map((order) => {
              const onlyProductsSum = Number(order.kitTotal ?? order.grandTotal - DELIVERY_FEE);
              return (
                <div key={order.id} className="glass-card rounded-[1.75rem] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/75">
                    <div>
                      <div className="font-bold text-base">
                        {order.clientName} — {order.segmentTitle}
                      </div>
                      <div className="text-xs text-[#7d5a68]">
                        {new Date(order.createdAt).toLocaleString('ru-RU')}
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <div className="text-[11px] text-[#7d5a68]">Сумма заказа</div>
                      <div className="font-bold text-lg text-[#3d232e]">
                        {formatPrice(onlyProductsSum)} ₽
                      </div>
                    </div>
                  </div>

                  {/* Кликабельные контакты клиента */}
                  <div className="flex flex-wrap gap-2">
                    <span className="glass-pill px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#c86d8c]" />
                      {order.clientName}
                    </span>
                    <a
                      href={buildTelHref(order.phone)}
                      className="glass-pill px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white/90"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#c86d8c]" />
                      {order.phone}
                    </a>
                    <a
                      href={buildWhatsappHref(order.whatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="glass-pill px-3 py-1.5 rounded-xl text-xs font-semibold text-[#047857] inline-flex items-center gap-1.5 hover:bg-white/90"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#059669]" />
                      WhatsApp: {order.whatsapp}
                    </a>
                  </div>

                  {/* Что заказано */}
                  <div className="flex flex-wrap gap-2">
                    {(order.items || []).map((item, idx) => (
                      <span
                        key={idx}
                        className="bg-white/65 border border-white/85 px-3 py-1.5 rounded-xl text-xs font-medium"
                      >
                        {item.category}: {item.name}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() =>
                setEditingItem({
                  segment: 'budget',
                  category: 'Сыворотка',
                  name: '',
                  price: '',
                  warehouse: 'Сухум',
                })
              }
              className="btn-rosegold px-5 py-3 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Добавить товар
            </button>
          </div>

          {editingItem && (
            <div className="glass-card rounded-[1.75rem] p-5 space-y-3 ring-2 ring-[#c86d8c]">
              <div className="font-bold text-sm">
                {editingItem.id ? 'Редактировать товар' : 'Новый товар'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <select
                  value={editingItem.segment}
                  onChange={(e) => setEditingItem({ ...editingItem, segment: e.target.value })}
                  className="glass-input px-3 py-2.5 rounded-xl text-sm"
                >
                  <option value="budget">Бюджетный</option>
                  <option value="medium">Средний</option>
                  <option value="premium">Премиум</option>
                </select>
                <select
                  value={editingItem.warehouse}
                  onChange={(e) => setEditingItem({ ...editingItem, warehouse: e.target.value })}
                  className="glass-input px-3 py-2.5 rounded-xl text-sm font-semibold text-[#9a3d5d]"
                >
                  {WAREHOUSE_CITIES.map((city) => (
                    <option key={city} value={city}>
                      Склад: {city}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Категория (Крем, Тонер)"
                  value={editingItem.category}
                  onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                  className="glass-input px-3 py-2.5 rounded-xl text-sm"
                />
                <input
                  type="number"
                  placeholder="Цена ₽"
                  value={editingItem.price}
                  onChange={(e) => setEditingItem({ ...editingItem, price: e.target.value })}
                  className="glass-input px-3 py-2.5 rounded-xl text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="Название средства"
                value={editingItem.name}
                onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                className="glass-input w-full px-3 py-2.5 rounded-xl text-sm"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    if (!editingItem.name.trim() || !editingItem.price) return;
                    onSaveItem(editingItem);
                    setEditingItem(null);
                  }}
                  className="btn-rosegold px-5 py-2.5 rounded-xl text-xs font-semibold"
                >
                  Сохранить
                </button>
                <button
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 text-xs text-[#7d5a68]"
                >
                  Отмена
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {['budget', 'medium', 'premium'].map((seg) => (
              <div key={seg} className="glass-card rounded-[1.75rem] p-5 space-y-3">
                <h3 className="font-bold text-base border-b border-white/75 pb-2">
                  {SEGMENT_META[seg].title}
                </h3>
                {catalog
                  .filter((c) => c.segment === seg)
                  .map((item) => {
                    const inactive = item.isActive === false;
                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl p-3.5 border flex items-start justify-between gap-2 transition ${
                          inactive
                            ? 'bg-white/30 border-white/50 opacity-55'
                            : 'bg-white/65 border-white/85'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold uppercase text-[#a0526d]">
                              {item.category}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#fce6ee] text-[#9e4262]">
                              {item.warehouse || 'Сухум'}
                            </span>
                          </div>
                          <div className="text-xs font-semibold mt-1">{item.name}</div>
                          <div className="text-xs font-bold text-[#6e4656] mt-0.5">
                            {formatPrice(item.price)} ₽
                          </div>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <button
                            onClick={() => setEditingItem(item)}
                            className="p-1.5 rounded-lg hover:bg-white/80 text-[#5b3846]"
                            title="Редактировать"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onToggleActive(item.id)}
                            className="p-1.5 rounded-lg hover:bg-[#fff1f2] text-[#e11d48]"
                            title={inactive ? 'Восстановить' : 'Скрыть'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ========================== 8. КАБИНЕТ ДОСТАВЩИКА / АДМИНА (МИХАИЛ) ==========================
function CourierAdminView({ user, orders, onUpdateStatus }) {
  return (
    <div className="space-y-6">
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#a0526d] flex items-center gap-1.5">
            <Truck className="w-4 h-4" />
            Администратор и доставщик • {user.name}
          </div>
          <h2 className="text-2xl font-bold text-[#3d232e] mt-1">
            Маршруты доставки ({orders.length})
          </h2>
          <p className="text-xs sm:text-sm text-[#745160] mt-1">
            Только логистика: где забрать (склады), куда отвезти, контакты и раздельный расчёт.
          </p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="glass-card rounded-[2rem] p-10 text-center text-sm text-[#745160]">
          Активных заказов на доставку пока нет.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const kitSum = Number(order.kitTotal ?? order.grandTotal - DELIVERY_FEE);
            const delFee = Number(order.deliveryFee ?? DELIVERY_FEE);
            const grand = kitSum + delFee;

            return (
              <div key={order.id} className="glass-card rounded-[2rem] p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/75">
                  <div>
                    <div className="font-bold text-base text-[#3d232e]">
                      {order.clientName} — {order.segmentTitle}
                    </div>
                    <div className="text-xs text-[#7d5a68]">
                      Заявка от {new Date(order.createdAt).toLocaleString('ru-RU')}
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold w-fit ${
                      order.status === 'delivered'
                        ? 'bg-[#f5f3ff] text-[#6d28d9]'
                        : order.status === 'approved_for_delivery'
                          ? 'bg-[#ecfdf5] text-[#047857]'
                          : 'bg-[#fff7ed] text-[#c2410c]'
                    }`}
                  >
                    {order.status === 'delivered'
                      ? 'Доставлено'
                      : order.status === 'approved_for_delivery'
                        ? 'Одобрено к доставке'
                        : 'Ожидает одобрения'}
                  </span>
                </div>

                {/* ГДЕ ЗАБРАТЬ И КУДА ОТВЕЗТИ */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white/65 border border-white/85 rounded-2xl p-4 space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#a0526d] flex items-center gap-1.5">
                      <Package className="w-4 h-4" />
                      Где забрать (склады)
                    </div>
                    {(order.items || []).map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-start justify-between gap-2 text-xs bg-white/75 rounded-xl px-3 py-2 border border-white/80"
                      >
                        <span className="font-medium">{item.name}</span>
                        <span className="px-2 py-0.5 rounded-full bg-[#fce6ee] text-[#9e4262] font-bold shrink-0">
                          {item.warehouse || 'Сухум'}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="bg-white/65 border border-white/85 rounded-2xl p-4 space-y-2.5 text-xs sm:text-sm">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#a0526d] flex items-center gap-1.5">
                      <MapPin className="w-4 h-4" />
                      Куда отвезти и контакты
                    </div>
                    <div>
                      <strong>Клиент:</strong> {order.clientName}
                    </div>
                    <div>
                      <strong>Адрес:</strong> {order.address}
                    </div>
                    <div>
                      <strong>Пятница:</strong> {order.deliveryTime}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <a
                        href={buildTelHref(order.phone)}
                        className="glass-pill px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white/90"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#c86d8c]" />
                        {order.phone}
                      </a>
                      <a
                        href={buildWhatsappHref(order.whatsapp)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="glass-pill px-3 py-1.5 rounded-xl text-xs font-semibold text-[#047857] inline-flex items-center gap-1.5 hover:bg-white/90"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#059669]" />
                        WhatsApp: {order.whatsapp}
                      </a>
                    </div>
                    {order.comment && (
                      <div className="text-xs text-[#6e4656]">
                        <strong>Комментарий:</strong> {order.comment}
                      </div>
                    )}
                  </div>
                </div>

                {/* РАЗДЕЛЬНЫЙ ФИНАНСОВЫЙ РАСЧЁТ */}
                <div className="bg-white/60 border border-white/85 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm">
                  <div className="flex flex-wrap gap-5">
                    <div>
                      <div className="text-[11px] text-[#7d5a68]">Сумма заказа (средства)</div>
                      <div className="font-bold text-[#3d232e]">{formatPrice(kitSum)} ₽</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#7d5a68]">Доставка</div>
                      <div className="font-bold text-[#9e4262]">{formatPrice(delFee)} ₽</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-[#7d5a68]">Итого к оплате</div>
                    <div className="text-lg font-bold text-[#3d232e]">{formatPrice(grand)} ₽</div>
                  </div>
                </div>

                {/* КНОПКИ ОДОБРЕНИЯ И ДОСТАВКИ */}
                <div className="flex flex-wrap gap-2">
                  {order.status === 'pending_review' && (
                    <button
                      onClick={() => onUpdateStatus(order.id, 'approved_for_delivery')}
                      className="btn-rosegold px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Одобрить доставку
                    </button>
                  )}

                  {order.status === 'approved_for_delivery' && (
                    <button
                      onClick={() => onUpdateStatus(order.id, 'delivered')}
                      className="px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold bg-gradient-to-r from-[#10b981] to-[#059669] text-white shadow-md flex items-center gap-1.5"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Доставлено
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ========================== ЭКСПОРТ С ERROR BOUNDARY ==========================
export default function App() {
  return (
    <ErrorBoundary>
      <FlaxAbkhazMain />
    </ErrorBoundary>
  );
}
```
