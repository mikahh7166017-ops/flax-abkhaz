import React, { useState, useEffect, useMemo, Component } from 'react';
import { auth, db } from './firebase';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
} from 'firebase/firestore';
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  User,
  LogOut,
  RefreshCw,
  Eye,
  EyeOff,
  ChevronLeft,
  Copy,
  Trash2,
  MessageCircle,
  Send,
  X,
  Save,
  Package,
  ShoppingBag,
  Plus,
  Minus,
  Image as ImageIcon,
  Upload,
  MapPin,
  Check,
} from 'lucide-react';

/* --- ПРАЗДНИЧНЫЕ СТИЛИ (ХВОЯ + ЗОЛОТО + СТЕКЛО) --- */
const APP_STYLES = `
  @keyframes snowFall {
    0% { transform: translateY(-10px) translateX(0); opacity: 0; }
    15% { opacity: 0.85; }
    90% { opacity: 0.8; }
    100% { transform: translateY(105vh) translateX(35px); opacity: 0.2; }
  }
  .flax-bg {
    background-color: #06150f;
    background-image:
      radial-gradient(circle at 15% 15%, rgba(18, 61, 43, 0.7) 0%, transparent 45%),
      radial-gradient(circle at 85% 25%, rgba(212, 175, 55, 0.14) 0%, transparent 40%),
      radial-gradient(circle at 50% 80%, rgba(11, 43, 30, 0.7) 0%, transparent 50%);
    color: #f5efe0;
  }
  .btn-gold {
    background: linear-gradient(135deg, #e8cb7a 0%, #c9a24b 50%, #9f7a28 100%);
    color: #1a1405;
    box-shadow: 0 4px 22px rgba(212, 175, 55, 0.35);
    font-weight: 600;
    transition: all 0.25s ease;
  }
  .btn-gold:hover {
    box-shadow: 0 6px 28px rgba(212, 175, 55, 0.55);
    transform: translateY(-1px);
  }
  .glass-card {
    background: rgba(10, 32, 23, 0.72);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(212, 175, 55, 0.28);
    box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.45);
  }
  .glass-pill {
    background: rgba(212, 175, 55, 0.12);
    border: 1px solid rgba(212, 175, 55, 0.32);
  }
  .glass-input {
    background: rgba(6, 21, 15, 0.7);
    border: 1px solid rgba(212, 175, 55, 0.3);
    color: #f5efe0;
  }
  .glass-input:focus {
    border-color: #d4af37;
    outline: none;
    box-shadow: 0 0 12px rgba(212, 175, 55, 0.3);
  }
`;

const SnowLayer = () => {
  const flakes = useMemo(() => {
    return Array.from({ length: 36 }).map((_, i) => ({
      id: i,
      left: `${(i * 2.8 + (i % 5) * 3) % 100}%`,
      size: `${Math.max(3, (i % 6) + 3)}px`,
      duration: `${6 + (i % 7) * 1.5}s`,
      delay: `${(i % 9) * 0.7}s`,
      opacity: 0.3 + (i % 5) * 0.14,
    }));
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          style={{
            position: 'absolute',
            top: '-15px',
            left: f.left,
            width: f.size,
            height: f.size,
            backgroundColor: '#ffffff',
            borderRadius: '50%',
            opacity: f.opacity,
            boxShadow: '0 0 6px rgba(255, 255, 255, 0.7)',
            animation: `snowFall ${f.duration} linear infinite`,
            animationDelay: f.delay,
          }}
        />
      ))}
    </div>
  );
};

/* --- СЖАТИЕ ФОТО ИЗ ПАМЯТИ ТЕЛЕФОНА ДЛЯ FIRESTORE --- */
function compressImageFileToDataUrl(file, maxSide = 720, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Не удалось загрузить изображение'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function getStockByCity(stocksMap, productId) {
  const st = stocksMap?.[productId] || INITIAL_STOCKS[productId] || { gagra: 0, gudauta: 0, sukhum: 0 };
  return {
    gagra: Math.max(0, Number(st.gagra) || 0),
    gudauta: Math.max(0, Number(st.gudauta) || 0),
    sukhum: Math.max(0, Number(st.sukhum) || 0),
  };
}

function formatWarehouseLabel(st) {
  const parts = [];
  if (st.gagra > 0) parts.push(`Гагра (${st.gagra} шт.)`);
  if (st.gudauta > 0) parts.push(`Гудаута (${st.gudauta} шт.)`);
  if (st.sukhum > 0) parts.push(`Сухум (${st.sukhum} шт.)`);
  return parts.length > 0 ? parts.join(' • ') : 'Нет в наличии на складах';
}

/* --- БАЗОВЫЙ КАТАЛОГ --- */
const PRICE_TIERS = [
  { id: 'budget', label: 'Бюджетный', short: 'Базовый' },
  { id: 'mid', label: 'Средний', short: 'Оптимальный' },
  { id: 'premium', label: 'Дорогой', short: 'Royal' },
];

const STEP_LABELS = {
  cleanser: 'Очищение',
  tonic: 'Тоник',
  serum: 'Сыворотка',
  cream: 'Крем',
  spf: 'SPF',
};

const STATUS_LABELS = {
  pending: 'Ожидает одобрения',
  approved: 'Одобрен в доставку',
  completed: 'Доставлен',
  rejected: 'Не подошло / Отказ',
};

const INITIAL_CATALOG = [
  { id: 'prod_cleanser_budget', name: 'Пенка мягкая Flax Start', step: 'cleanser', tier: 'budget', price: 1200, description: 'Мягкое утреннее и вечернее очищение без пересушивания.', photoUrl: '', tags: ['dry', 'sensitive', 'normal'], visible: true },
  { id: 'prod_cleanser_mid', name: 'Пенка деликатная Flax Cleanser', step: 'cleanser', tier: 'mid', price: 1650, description: 'Деликатная пенка с сохранением липидного барьера.', photoUrl: '', tags: ['dry', 'sensitive', 'normal'], visible: true },
  { id: 'prod_cleanser_premium', name: 'Энзимный мусс Royal Flax', step: 'cleanser', tier: 'premium', price: 2500, description: 'Премиальный мусс для мягкого обновления и гладкости.', photoUrl: '', tags: ['dry', 'sensitive', 'aging', 'royal'], visible: true },
  { id: 'prod_cleanser_acne_mid', name: 'Очищающий гель Flax Pure Salicylic', step: 'cleanser', tier: 'mid', price: 1750, description: 'Гель для проблемной и комбинированной кожи.', photoUrl: '', tags: ['oily', 'acne', 'combination'], visible: true },
  { id: 'prod_tonic_budget', name: 'Тоник освежающий Flax Base', step: 'tonic', tier: 'budget', price: 1050, description: 'Восстанавливает pH после умывания.', photoUrl: '', tags: ['dry', 'sensitive', 'normal', 'combination'], visible: true },
  { id: 'prod_tonic_mid', name: 'Гидролат-тоник Новогоднее увлажнение', step: 'tonic', tier: 'mid', price: 1450, description: 'Увлажняющий тоник для зимнего комфорта.', photoUrl: '', tags: ['dry', 'sensitive', 'normal', 'combination'], visible: true },
  { id: 'prod_tonic_premium', name: 'Эссенция-мист Gold Dew', step: 'tonic', tier: 'premium', price: 2300, description: 'Эссенция-мист с эффектом сияния.', photoUrl: '', tags: ['aging', 'royal', 'dull'], visible: true },
  { id: 'prod_serum_budget', name: 'Гель-сыворотка Aqua Lite', step: 'serum', tier: 'budget', price: 1850, description: 'Лёгкое увлажнение без утяжеления.', photoUrl: '', tags: ['oily', 'combination', 'normal'], visible: true },
  { id: 'prod_serum_mid', name: 'Сыворотка Зимнее Сияние с Витамином С', step: 'serum', tier: 'mid', price: 2900, description: 'Выравнивает тон и добавляет здоровое сияние.', photoUrl: '', tags: ['pigment', 'aging', 'normal', 'dull'], visible: true },
  { id: 'prod_serum_premium', name: 'Золотая лифтинг-маска Royal Gold 2027', step: 'serum', tier: 'premium', price: 4200, description: 'Интенсивный уход для тонуса и упругости.', photoUrl: '', tags: ['aging', 'dry', 'royal'], visible: true },
  { id: 'prod_cream_budget', name: 'Крем базовый Зимний комфорт', step: 'cream', tier: 'budget', price: 1700, description: 'Базовый защитный крем на каждый день.', photoUrl: '', tags: ['dry', 'sensitive', 'winter'], visible: true },
  { id: 'prod_cream_mid', name: 'Питательный барьерный крем Зимняя Хвоя', step: 'cream', tier: 'mid', price: 2600, description: 'Питает и защищает от холодного ветра.', photoUrl: '', tags: ['dry', 'sensitive', 'winter', 'oily', 'combination'], visible: true },
  { id: 'prod_cream_premium', name: 'Регенерирующий крем Royal Barrier', step: 'cream', tier: 'premium', price: 3900, description: 'Глубокое восстановление барьера кожи.', photoUrl: '', tags: ['aging', 'dry', 'royal', 'winter'], visible: true },
  { id: 'prod_spf_budget', name: 'Флюид SPF 50 Daily', step: 'spf', tier: 'budget', price: 1500, description: 'Ежедневная защита от UV-излучения.', photoUrl: '', tags: ['all', 'spf'], visible: true },
  { id: 'prod_spf_mid', name: 'Защитный крем Flax Velvet SPF 50+', step: 'spf', tier: 'mid', price: 2200, description: 'Бархатный финиш и надёжный SPF.', photoUrl: '', tags: ['all', 'spf', 'pigment', 'winter'], visible: true },
  { id: 'prod_spf_premium', name: 'Антивозрастной экран Gold SPF 50+', step: 'spf', tier: 'premium', price: 3100, description: 'Защита от фотостарения с уходовым комплексом.', photoUrl: '', tags: ['all', 'spf', 'aging', 'royal'], visible: true },
];

const INITIAL_STOCKS = {
  prod_cleanser_budget: { gagra: 10, gudauta: 6, sukhum: 14 },
  prod_cleanser_mid: { gagra: 8, gudauta: 4, sukhum: 14 },
  prod_cleanser_premium: { gagra: 4, gudauta: 2, sukhum: 7 },
  prod_cleanser_acne_mid: { gagra: 6, gudauta: 3, sukhum: 11 },
  prod_tonic_budget: { gagra: 12, gudauta: 8, sukhum: 16 },
  prod_tonic_mid: { gagra: 10, gudauta: 7, sukhum: 20 },
  prod_tonic_premium: { gagra: 5, gudauta: 3, sukhum: 8 },
  prod_serum_budget: { gagra: 9, gudauta: 5, sukhum: 12 },
  prod_serum_mid: { gagra: 5, gudauta: 2, sukhum: 9 },
  prod_serum_premium: { gagra: 3, gudauta: 2, sukhum: 6 },
  prod_cream_budget: { gagra: 11, gudauta: 6, sukhum: 15 },
  prod_cream_mid: { gagra: 7, gudauta: 5, sukhum: 13 },
  prod_cream_premium: { gagra: 4, gudauta: 2, sukhum: 7 },
  prod_spf_budget: { gagra: 10, gudauta: 7, sukhum: 14 },
  prod_spf_mid: { gagra: 9, gudauta: 6, sukhum: 15 },
  prod_spf_premium: { gagra: 5, gudauta: 3, sukhum: 9 },
};

/* --- 20 ВОПРОСОВ КВИЗА ПО КОЖЕ --- */
const QUIZ_QUESTIONS = [
  { id: 1, title: 'Ваша возрастная категория?', options: [{ label: 'До 25 лет', val: 'young' }, { label: '25–35 лет', val: 'mid' }, { label: '35–45 лет', val: 'adult' }, { label: '45+ лет', val: 'mature' }] },
  { id: 2, title: 'Ощущения на коже через 30 минут после умывания водой?', options: [{ label: 'Сильная стянутость и дискомфорт', val: 'dry' }, { label: 'Комфортно, сухости нет', val: 'normal' }, { label: 'Т-зона блестит, щёки в норме', val: 'combo' }, { label: 'Быстрый жирный блеск по всему лицу', val: 'oily' }] },
  { id: 3, title: 'Как ваша кожа реагирует на холодный зимний ветер в Абхазии?', options: [{ label: 'Покраснения, жжение, шелушения', val: 'sensitive' }, { label: 'Обычная сухость, спасает плотный крем', val: 'dry' }, { label: 'Практически не реагирует', val: 'resilient' }] },
  { id: 4, title: 'Беспокоят ли вас воспаления и акне?', options: [{ label: 'Постоянно, частые высыпания', val: 'acne_high' }, { label: 'Периодически перед циклом/стрессом', val: 'acne_mid' }, { label: 'Крайне редко или никогда', val: 'no_acne' }] },
  { id: 5, title: 'Состояние пор на лице?', options: [{ label: 'Узкие, практически незаметные', val: 'pores_tight' }, { label: 'Расширены преимущественно в Т-зоне', val: 'pores_tzone' }, { label: 'Расширены по всему лицу, склонны к чёрным точкам', val: 'pores_large' }] },
  { id: 6, title: 'Есть ли пигментные пятна или следы постакне?', options: [{ label: 'Да, выраженная пигментация', val: 'pigment_yes' }, { label: 'Неровный тон, тусклость кожи', val: 'dull_tone' }, { label: 'Тон ровный, пигментации нет', val: 'tone_clear' }] },
  { id: 7, title: 'Используете ли вы солнцезащитный SPF-крем зимой?', options: [{ label: 'Каждый день перед выходом', val: 'spf_daily' }, { label: 'Только в яркие солнечные дни', val: 'spf_rare' }, { label: 'Зимой совсем не использую', val: 'spf_never' }] },
  { id: 8, title: 'Склонна ли кожа к куперозу (сосудистой сеточке у носа/щёк)?', options: [{ label: 'Да, сосуды заметны и легко краснеют', val: 'rosacea_yes' }, { label: 'Только при сильном морозе или в бане', val: 'rosacea_mild' }, { label: 'Нет, сосудистых звёздочек нет', val: 'rosacea_no' }] },
  { id: 9, title: 'Беспокоят ли вас мимические морщинки или потеря упругости?', options: [{ label: 'Да, замечаю снижение тонуса и глубокие линии', val: 'aging_high' }, { label: 'Только тонкие линии обезвоженности вокруг глаз', val: 'aging_mild' }, { label: 'Кожа плотная и упругая', val: 'aging_none' }] },
  { id: 10, title: 'Бывает ли шелушение кожи зимой?', options: [{ label: 'Часто, особенно щёки и крылья носа', val: 'flake_often' }, { label: 'Иногда при сильном перепаде температур', val: 'flake_rare' }, { label: 'Никогда', val: 'flake_never' }] },
  { id: 11, title: 'Какой текстуре крема вы отдаёте предпочтение?', options: [{ label: 'Плотные питательные бальзамы и липиды', val: 'tex_rich' }, { label: 'Лёгкие увлажняющие кремы-эмульсии', val: 'tex_light' }, { label: 'Невесомые гели и флюиды без масел', val: 'tex_gel' }] },
  { id: 12, title: 'Реакция на новые косметические продукты с активами?', options: [{ label: 'Часто аллергия, покалывание и сыпь', val: 'react_high' }, { label: 'Иногда лёгкое временное покраснение', val: 'react_mid' }, { label: 'Кожа переносит любые компоненты', val: 'react_none' }] },
  { id: 13, title: 'Ощущаете ли вы отёчность по утрам?', options: [{ label: 'Часто в зоне век и овала лица', val: 'edema_yes' }, { label: 'Только после солёного или недосыпа', val: 'edema_rare' }, { label: 'Нет, отёков не бывает', val: 'edema_no' }] },
  { id: 14, title: 'Используете ли кислоты (AHA/BHA) или ретинол?', options: [{ label: 'Да, регулярно в вечернем уходе', val: 'actives_yes' }, { label: 'Пробовала, но возникло раздражение', val: 'actives_failed' }, { label: 'Никогда не использовала', val: 'actives_no' }] },
  { id: 15, title: 'Как кожа ведёт себя в помещениях с кондиционером или обогревателем?', options: [{ label: 'Моментально пересыхает и «горит»', val: 'heater_dry' }, { label: 'Начинает быстрее блестеть от сухости', val: 'heater_oily' }, { label: 'Не замечаю изменений', val: 'heater_ok' }] },
  { id: 16, title: 'Как часто вы наносите декоративную косметику (тон, пудра)?', options: [{ label: 'Каждый день', val: 'makeup_daily' }, { label: '2–3 раза в неделю', val: 'makeup_mid' }, { label: 'Редко или совсем без макияжа', val: 'makeup_none' }] },
  { id: 17, title: 'Есть ли тёмные круги под глазами?', options: [{ label: 'Да, выраженные тени и усталый взгляд', val: 'eyes_dark' }, { label: 'Только при недосыпе', val: 'eyes_mild' }, { label: 'Нет, зона вокруг глаз свежая', val: 'eyes_clear' }] },
  { id: 18, title: 'Сколько чистой воды вы выпиваете за день?', options: [{ label: 'Меньше 1 литра', val: 'water_low' }, { label: '1–2 литра', val: 'water_norm' }, { label: 'Более 2 литров', val: 'water_high' }] },
  { id: 19, title: 'Какая главная цель новогоднего преображения кожи?', options: [{ label: 'Интенсивное питание и устранение сухости', val: 'goal_moisture' }, { label: 'Чистые поры и снятие воспалений', val: 'goal_clean' }, { label: 'Праздничное сияние и осветление тона', val: 'goal_glow' }, { label: 'Лифтинг, упругость и гладкость морщинок', val: 'goal_royal' }] },
  { id: 20, title: 'В каком городе Абхазии вам удобнее всего получить заказ в пятницу?', options: [{ label: 'Гагра (ул. Абаата / ТЦ Континент)', val: 'gagra' }, { label: 'Гудаута (Центральная площадь)', val: 'gudauta' }, { label: 'Сухум (проспект Аиааира / Набережная)', val: 'sukhum' }] },
];

const STEPS_ORDER = ['cleanser', 'tonic', 'serum', 'cream', 'spf'];

function pickProductForStep(catalog, step, tier, preferredTags) {
  const visibleInStep = catalog.filter((p) => p.visible !== false && p.step === step);
  if (visibleInStep.length === 0) return null;

  const score = (p) => {
    const tagMatches = (p.tags || []).filter((t) => preferredTags.includes(t)).length;
    const tierBonus = p.tier === tier ? 10 : 0;
    return tierBonus + tagMatches;
  };

  const exactTier = visibleInStep.filter((p) => p.tier === tier);
  const pool = exactTier.length > 0 ? exactTier : visibleInStep;
  return [...pool].sort((a, b) => score(b) - score(a))[0];
}

function buildProtocolForTier(catalog, answers, tier) {
  const ans2 = answers[2] || '';
  const ans3 = answers[3] || '';
  const ans4 = answers[4] || '';
  const ans7 = answers[7] || '';
  const ans12 = answers[12] || '';
  const ans19 = answers[19] || '';

  let skinType = 'Нормальная / Комбинированная';
  const warnings = [];
  const preferredTags = ['all'];

  if (ans2 === 'dry') {
    skinType = 'Сухая, склонная к обезвоживанию';
    preferredTags.push('dry', 'winter');
  } else if (ans2 === 'oily') {
    skinType = 'Жирная, склонная к блеску';
    preferredTags.push('oily', 'combination');
  } else if (ans2 === 'combo') {
    skinType = 'Комбинированная зимняя';
    preferredTags.push('combination', 'normal');
  } else {
    preferredTags.push('normal');
  }

  if (ans3 === 'sensitive' || ans12 === 'react_high') {
    preferredTags.push('sensitive');
    warnings.push('Высокая чувствительность: вводите новые продукты по очереди с интервалом 3 дня, избегая агрессивных скрабов.');
  }
  if (ans4 === 'acne_high' || ans4 === 'acne_mid') {
    preferredTags.push('acne');
  }
  if (ans7 === 'spf_never' || ans7 === 'spf_rare') {
    preferredTags.push('spf');
    warnings.push('Внимание к SPF: солнце Абхазии активно даже зимой. Обязательно используйте SPF 50+ для защиты от фотостарения.');
  }
  if (ans19 === 'goal_royal') {
    preferredTags.push('royal', 'aging');
  } else if (ans19 === 'goal_glow') {
    preferredTags.push('pigment', 'dull');
  }

  const stepsToInclude = ans7 === 'spf_daily' && tier === 'budget'
    ? STEPS_ORDER.filter((s) => s !== 'spf')
    : STEPS_ORDER;

  const products = stepsToInclude
    .map((step) => pickProductForStep(catalog, step, tier, preferredTags))
    .filter(Boolean);

  const totalSum = products.reduce((sum, p) => sum + (Number(p.price) || 0), 0);
  const tierInfo = PRICE_TIERS.find((t) => t.id === tier) || PRICE_TIERS[1];

  return {
    skinType,
    tier,
    tierLabel: tierInfo.label,
    recommendedSet: `${tierInfo.label} уход (${skinType})`,
    warnings,
    products,
    totalSum,
    preferredCity: answers[20] || 'sukhum',
  };
}

const ADMIN_EMAIL = 'mika.hh@mail.ru';
const COSMETOLOGIST_DOMAIN = '@flax.ad';

function getRoleByEmail(email) {
  const clean = (email || '').trim().toLowerCase();
  if (clean === ADMIN_EMAIL) return 'admin';
  if (clean.endsWith(COSMETOLOGIST_DOMAIN)) return 'cosmetologist';
  return 'client';
}

const CART_STORAGE_KEY = 'flax_winter_cart_2027';

/* --- ОСНОВНОЙ КОМПОНЕНТ APP --- */
function FlaxAppContent() {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [view, setView] = useState('home');
  const [quizStep, setQuizStep] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [selectedTier, setSelectedTier] = useState('mid');
  const [isDeliveryOpen, setIsDeliveryOpen] = useState(false);
  const [checkoutPayload, setCheckoutPayload] = useState(null);
  const [chatOrderId, setChatOrderId] = useState(null);

  const [cart, setCart] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [catalog, setCatalog] = useState(INITIAL_CATALOG);
  const [stocksMap, setStocksMap] = useState({});
  const [ordersByUid, setOrdersByUid] = useState([]);
  const [ordersByEmail, setOrdersByEmail] = useState([]);
  const [toastMessage, setToastMessage] = useState('');

  const userEmail = (user?.email || '').trim().toLowerCase();
  const role = user ? getRoleByEmail(userEmail) : 'guest';
  const isAdmin = role === 'admin';
  const isCosmetologist = role === 'cosmetologist';
  const isClient = role === 'client';
  const isStaff = isAdmin || isCosmetologist;
  const canSeeStocks = isStaff;
  const canUseCart = !isStaff;

  const notify = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3800);
  };

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {}
  }, [cart]);

  const addToCart = (product) => {
    if (!canUseCart || !product) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: Number(product.price) || 0,
          step: product.step || 'cream',
          tier: product.tier || 'mid',
          photoUrl: product.photoUrl || '',
          qty: 1,
        },
      ];
    });
    notify(`Добавлено в корзину: ${product.name}`);
  };

  const addProtocolToCart = (products) => {
    if (!canUseCart || !Array.isArray(products) || products.length === 0) return;
    setCart((prev) => {
      const next = [...prev];
      products.forEach((p) => {
        const idx = next.findIndex((i) => i.id === p.id);
        if (idx >= 0) {
          next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        } else {
          next.push({
            id: p.id,
            name: p.name,
            price: Number(p.price) || 0,
            step: p.step || 'cream',
            tier: p.tier || 'mid',
            photoUrl: p.photoUrl || '',
            qty: 1,
          });
        }
      });
      return next;
    });
    notify('Весь набор добавлен в корзину');
    setIsCartOpen(true);
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const clearCart = () => setCart([]);

  const cartCount = useMemo(() => cart.reduce((s, i) => s + (Number(i.qty) || 0), 0), [cart]);
  const cartTotal = useMemo(
    () => cart.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 0), 0),
    [cart]
  );

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'products'),
      (snap) => {
        if (snap.empty) {
          setCatalog(INITIAL_CATALOG);
          return;
        }
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        setCatalog(list);
      },
      (err) => console.error('Products read error:', err)
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !canSeeStocks) {
      setStocksMap({});
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'product_stocks'),
      (snap) => {
        const map = {};
        snap.forEach((d) => {
          map[d.id] = d.data()?.stocks || { gagra: 0, gudauta: 0, sukhum: 0 };
        });
        setStocksMap(map);
      },
      (err) => console.error('Stocks read error:', err)
    );
    return () => unsub();
  }, [authReady, canSeeStocks]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const snap = await getDoc(doc(db, 'users', currentUser.uid));
          setUserProfile(snap.exists() ? snap.data() : null);
        } catch (e) {
          console.error('Profile load error:', e);
        }
      } else {
        setUserProfile(null);
        setOrdersByUid([]);
        setOrdersByEmail([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (isStaff && isCartOpen) {
      setIsCartOpen(false);
    }
    if (!user && (view === 'client' || view === 'cosmetologist' || view === 'courier' || view === 'chats')) {
      setView('auth');
      return;
    }
    if (view === 'courier' && !isAdmin) {
      setView(isCosmetologist ? 'cosmetologist' : 'client');
      return;
    }
    if (view === 'cosmetologist' && !isCosmetologist) {
      setView(isAdmin ? 'courier' : 'client');
      return;
    }
    if (view === 'chats' && isAdmin) {
      setView('courier');
      return;
    }
    if (view === 'client' && (isAdmin || isCosmetologist)) {
      setView(isAdmin ? 'courier' : 'cosmetologist');
    }
    if (isAdmin && (view === 'catalog' || view === 'home')) {
      setView('courier');
    }
  }, [authReady, user, view, isAdmin, isCosmetologist, isStaff, isCartOpen]);

  useEffect(() => {
    if (!authReady || !user) return;
    const colRef = collection(db, 'orders');

    if (isAdmin || isCosmetologist) {
      const unsubAll = onSnapshot(
        colRef,
        (snap) => {
          const list = [];
          snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
          setOrdersByUid(list);
          setOrdersByEmail([]);
        },
        (err) => {
          console.error('Orders read error:', err);
          notify(`Ошибка чтения заказов: ${err.code || err.message}`);
        }
      );
      return () => unsubAll();
    }

    const unsubUid = onSnapshot(
      query(colRef, where('userId', '==', user.uid)),
      (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        setOrdersByUid(list);
      },
      (err) => notify(`Ошибка чтения заказов: ${err.code || err.message}`)
    );

    const unsubEmail = userEmail
      ? onSnapshot(
          query(colRef, where('email', '==', userEmail)),
          (snap) => {
            const list = [];
            snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
            setOrdersByEmail(list);
          },
          () => {}
        )
      : () => {};

    return () => {
      unsubUid();
      unsubEmail();
    };
  }, [authReady, user?.uid, userEmail, isAdmin, isCosmetologist]);

  const orders = useMemo(() => {
    const map = new Map();
    ordersByUid.forEach((o) => map.set(o.id, o));
    ordersByEmail.forEach((o) => map.set(o.id, o));
    return Array.from(map.values());
  }, [ordersByUid, ordersByEmail]);

  const activeChatOrder = useMemo(
    () => orders.find((o) => o.id === chatOrderId) || null,
    [orders, chatOrderId]
  );

  const analysis = useMemo(
    () => buildProtocolForTier(catalog, quizAnswers, selectedTier),
    [catalog, quizAnswers, selectedTier]
  );

  const openProtocolDelivery = () => {
    setCheckoutPayload({
      source: 'protocol',
      tier: analysis.tier,
      tierLabel: analysis.tierLabel,
      recommendedSet: analysis.recommendedSet,
      skinType: analysis.skinType,
      preferredCity: analysis.preferredCity,
      totalSum: analysis.totalSum,
      products: analysis.products,
    });
    setIsDeliveryOpen(true);
  };

  const openCartDelivery = () => {
    if (!canUseCart || cart.length === 0) return;
    const expandedItems = cart.map((item) => ({
      id: item.id,
      name: item.name,
      price: Number(item.price) || 0,
      qty: Math.max(1, Number(item.qty) || 1),
      step: item.step || 'catalog',
      tier: item.tier || 'mid',
    }));
    setIsCartOpen(false);
    setCheckoutPayload({
      source: 'cart',
      tier: 'mixed',
      tierLabel: 'Корзина',
      recommendedSet: `Заказ из каталога (${cartCount} шт.)`,
      skinType: 'По выбору клиента',
      preferredCity: userProfile?.city || 'sukhum',
      totalSum: cartTotal,
      products: expandedItems,
    });
    setIsDeliveryOpen(true);
  };

  const handleAnswerSelect = (val) => {
    const curQ = QUIZ_QUESTIONS[quizStep];
    const nextAnswers = { ...quizAnswers, [curQ.id]: val };
    setQuizAnswers(nextAnswers);

    if (quizStep < QUIZ_QUESTIONS.length - 1) {
      setQuizStep(quizStep + 1);
    } else {
      setSelectedTier('mid');
      setView('results');
    }
  };

  return (
    <div className="flax-bg relative min-h-screen font-sans selection:bg-[#d4af37]/30 selection:text-[#fff8e1]">
      <style>{APP_STYLES}</style>
      <SnowLayer />

      <div className="relative z-20 border-b border-[#d4af37]/20 bg-[#04100b]/90 px-4 py-2 text-center text-xs tracking-wider text-[#e8cb7a] backdrop-blur-md sm:text-sm">
        С Новым 2027 годом! Доставка по Абхазии каждую пятницу: Гагра • Гудаута • Сухум
      </div>

      <header className="relative z-20 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4">
        <div
          onClick={() => setView(isAdmin ? 'courier' : isCosmetologist ? 'cosmetologist' : 'home')}
          className="cursor-pointer text-xl font-bold tracking-widest text-[#e8cb7a] transition-opacity hover:opacity-90 sm:text-2xl"
        >
          FLAX ABKHAZ <span className="text-xs font-normal text-[#d4af37]/70">2027</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          {/* У курьера/админа убраны каталог и корзина */}
          {!isAdmin && (
            <button
              onClick={() => setView('catalog')}
              className={`glass-pill rounded-full px-3 py-1.5 hover:bg-[#d4af37]/20 ${
                view === 'catalog' ? 'border-[#d4af37] bg-[#d4af37]/25 text-[#fff8e1]' : ''
              }`}
            >
              Каталог
            </button>
          )}

          {/* Корзина только у клиента и гостя */}
          {canUseCart && (
            <button
              onClick={() => setIsCartOpen(true)}
              className="glass-pill relative flex items-center space-x-1 rounded-full px-3 py-1.5 hover:bg-[#d4af37]/20"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-[#e8cb7a]" />
              <span>Корзина</span>
              {cartCount > 0 && (
                <span className="ml-0.5 rounded-full bg-[#d4af37] px-1.5 py-0.5 text-[10px] font-bold text-[#06150f]">
                  {cartCount}
                </span>
              )}
            </button>
          )}

          {user ? (
            <>
              {isClient && (
                <>
                  <button onClick={() => setView('client')} className="glass-pill rounded-full px-3 py-1.5 hover:bg-[#d4af37]/20">
                    Кабинет
                  </button>
                  <button onClick={() => setView('chats')} className="glass-pill flex items-center space-x-1 rounded-full px-3 py-1.5 hover:bg-[#d4af37]/20">
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Чаты</span>
                  </button>
                </>
              )}
              {isCosmetologist && (
                <>
                  <button onClick={() => setView('cosmetologist')} className="glass-pill rounded-full px-3 py-1.5 hover:bg-[#d4af37]/20">
                    Косметолог
                  </button>
                  <button onClick={() => setView('chats')} className="glass-pill flex items-center space-x-1 rounded-full px-3 py-1.5 hover:bg-[#d4af37]/20">
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Чаты</span>
                  </button>
                </>
              )}
              {isAdmin && (
                <button onClick={() => setView('courier')} className="glass-pill rounded-full px-3 py-1.5 hover:bg-[#d4af37]/20">
                  Заказы курьера
                </button>
              )}
              <button onClick={() => signOut(auth)} className="rounded-full p-1.5 text-red-300 hover:bg-red-950/40" title="Выход">
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button
              onClick={() => setView('auth')}
              className="glass-pill flex items-center space-x-1.5 rounded-full px-4 py-1.5 text-[#e8cb7a] hover:bg-[#d4af37]/20"
            >
              <User className="h-4 w-4" />
              <span>Вход / Регистрация</span>
            </button>
          )}
        </div>
      </header>

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl border border-[#d4af37]/40 bg-[#081e14] px-4 py-3 text-sm text-[#e8cb7a] shadow-2xl backdrop-blur-md">
          {toastMessage}
        </div>
      )}

      <main className="relative z-20 mx-auto max-w-5xl px-4 py-8">
        {view === 'home' && !isAdmin && (
          <HomeView
            onStartQuiz={() => {
              setQuizStep(0);
              setQuizAnswers({});
              setView('quiz');
            }}
            onOpenCatalog={() => setView('catalog')}
          />
        )}

        {view === 'catalog' && !isAdmin && (
          <CatalogView
            catalog={catalog}
            stocksMap={stocksMap}
            canAddToCart={canUseCart}
            onAddToCart={addToCart}
          />
        )}

        {view === 'quiz' && (
          <QuizView
            step={quizStep}
            total={QUIZ_QUESTIONS.length}
            question={QUIZ_QUESTIONS[quizStep]}
            selectedVal={quizAnswers[QUIZ_QUESTIONS[quizStep]?.id]}
            onSelect={handleAnswerSelect}
            onPrev={() => quizStep > 0 && setQuizStep(quizStep - 1)}
          />
        )}

        {view === 'results' && (
          <ResultsView
            analysis={analysis}
            selectedTier={selectedTier}
            onSelectTier={setSelectedTier}
            onOpenDelivery={openProtocolDelivery}
            showCartButton={canUseCart}
            onAddSetToCart={() => addProtocolToCart(analysis.products)}
            onRetake={() => {
              setQuizStep(0);
              setQuizAnswers({});
              setView('quiz');
            }}
          />
        )}

        {view === 'auth' && (
          <AuthView
            onSuccess={(loggedUser, profileData) => {
              if (profileData) setUserProfile(profileData);
              const r = getRoleByEmail(loggedUser?.email);
              notify('Вы успешно вошли в систему');
              if (r === 'admin') setView('courier');
              else if (r === 'cosmetologist') setView('cosmetologist');
              else setView('client');
            }}
          />
        )}

        {view === 'client' && isClient && (
          <ClientCabinetView
            user={user}
            orders={orders}
            onOpenChat={(orderId) => setChatOrderId(orderId)}
            onReorder={(order) => {
              setCheckoutPayload({
                source: 'reorder',
                tier: order.priceTier || 'mid',
                tierLabel: PRICE_TIERS.find((t) => t.id === order.priceTier)?.label || 'Средний',
                recommendedSet: order.set || 'Повторный заказ',
                skinType: order.skinType || 'Не указан',
                preferredCity: order.city || 'sukhum',
                totalSum: Number(order.totalSum) || 0,
                products: Array.isArray(order.items) ? order.items : [],
              });
              setIsDeliveryOpen(true);
              notify(`Оформление повторного заказа «${order.set}»`);
            }}
          />
        )}

        {view === 'chats' && (isClient || isCosmetologist) && (
          <ChatsListView
            orders={orders}
            role={role}
            onOpenChat={(orderId) => setChatOrderId(orderId)}
          />
        )}

        {view === 'cosmetologist' && isCosmetologist && (
          <CosmetologistView
            orders={orders}
            catalog={catalog}
            stocksMap={stocksMap}
            onOpenChat={(orderId) => setChatOrderId(orderId)}
            notify={notify}
          />
        )}

        {view === 'courier' && isAdmin && (
          <CourierAdminView
            orders={orders}
            stocksMap={stocksMap}
            notify={notify}
          />
        )}
      </main>

      {canUseCart && isCartOpen && (
        <CartModal
          cart={cart}
          total={cartTotal}
          onUpdateQty={updateCartQty}
          onRemove={removeFromCart}
          onClear={clearCart}
          onClose={() => setIsCartOpen(false)}
          onCheckout={openCartDelivery}
        />
      )}

      {isDeliveryOpen && (
        <DeliveryModal
          payload={checkoutPayload || {
            source: 'protocol',
            tier: analysis.tier,
            tierLabel: analysis.tierLabel,
            recommendedSet: analysis.recommendedSet,
            skinType: analysis.skinType,
            preferredCity: analysis.preferredCity,
            totalSum: analysis.totalSum,
            products: analysis.products,
          }}
          user={user}
          userProfile={userProfile}
          onProfileSaved={(updated) => setUserProfile((prev) => ({ ...(prev || {}), ...updated }))}
          onClose={() => setIsDeliveryOpen(false)}
          onError={(msg) => notify(msg)}
          onSuccess={(orderId, source) => {
            if (source === 'cart') clearCart();
            setIsDeliveryOpen(false);
            setCheckoutPayload(null);
            notify(`Заказ #${orderId.slice(-4)} успешно зарегистрирован на пятницу!`);
            if (isClient) setView('client');
          }}
        />
      )}

      {activeChatOrder && (
        <OrderChatModal
          order={activeChatOrder}
          senderRole={isCosmetologist ? 'cosmetologist' : 'client'}
          onClose={() => setChatOrderId(null)}
          notify={notify}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FlaxAppContent />
    </ErrorBoundary>
  );
}

/* --- 1. ГЛАВНЫЙ ЭКРАН --- */
function HomeView({ onStartQuiz, onOpenCatalog }) {
  return (
    <div className="space-y-12 text-center">
      <div className="mx-auto max-w-3xl space-y-4 pt-6">
        <div className="glass-pill mx-auto inline-flex items-center space-x-2 rounded-full px-4 py-1.5 text-xs text-[#e8cb7a]">
          <Sparkles className="h-4 w-4" />
          <span>Новогодний тест ухода Flax 2027</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#f5efe0] sm:text-5xl">
          С Новым 2027 годом! <br />
          <span className="bg-gradient-to-r from-[#e8cb7a] via-[#f7e8a9] to-[#c9a24b] bg-clip-text text-transparent">
            Подарите коже зимнее сияние
          </span>
        </h1>
        <p className="text-sm leading-relaxed text-[#d4af37]/80 sm:text-base">
          Пройдите тест из 20 вопросов или выберите средства в каталоге с доставкой в Гагру, Гудауту или Сухум.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-4">
          <button onClick={onStartQuiz} className="btn-gold rounded-full px-8 py-3.5 text-base sm:text-lg">
            Подобрать уход прямо сейчас
          </button>
          <button onClick={onOpenCatalog} className="glass-pill rounded-full px-6 py-3.5 text-sm text-[#e8cb7a] hover:bg-[#d4af37]/20">
            Открыть каталог
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 text-left md:grid-cols-3">
        <div className="glass-card rounded-2xl p-6">
          <div className="text-xs uppercase tracking-wider text-[#d4af37]">Бюджетный сегмент</div>
          <h3 className="mt-2 text-lg font-bold text-[#f5efe0]">Базовый зимний старт</h3>
          <p className="mt-2 text-xs leading-relaxed text-gray-300">
            Очищение, тонизация и защита барьера по доступной цене — состав и сумма рассчитываются по каталогу.
          </p>
        </div>

        <div className="glass-card relative rounded-2xl border-[#d4af37]/50 p-6 shadow-xl">
          <span className="absolute -top-3 right-4 rounded-full bg-[#d4af37] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#06150f]">
            Рекомендуем
          </span>
          <div className="text-xs uppercase tracking-wider text-[#d4af37]">Средний сегмент</div>
          <h3 className="mt-2 text-lg font-bold text-[#f5efe0]">Сияние &amp; Защита</h3>
          <p className="mt-2 text-xs leading-relaxed text-gray-300">
            Сбалансированный курс с активами и SPF 50+ под ваш тип кожи.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-6">
          <div className="text-xs uppercase tracking-wider text-[#d4af37]">Дорогой сегмент</div>
          <h3 className="mt-2 text-lg font-bold text-[#f5efe0]">Роскошное преображение Royal</h3>
          <p className="mt-2 text-xs leading-relaxed text-gray-300">
            Премиальные формулы и интенсивный лифтинг с актуальным расчётом стоимости.
          </p>
        </div>
      </div>
    </div>
  );
}

/* --- КАТАЛОГ ТОВАРОВ (С НАЛИЧИЕМ И СКЛАДАМИ ДЛЯ КЛИЕНТА) --- */
function CatalogView({ catalog, stocksMap, canAddToCart, onAddToCart }) {
  const [stepFilter, setStepFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState('all');

  const items = useMemo(() => {
    return catalog.filter((p) => {
      if (p.visible === false) return false;
      if (stepFilter !== 'all' && p.step !== stepFilter) return false;
      if (tierFilter !== 'all' && p.tier !== tierFilter) return false;
      return true;
    });
  }, [catalog, stepFilter, tierFilter]);

  return (
    <div className="space-y-6">
      <div className="glass-card space-y-4 rounded-3xl p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-bold text-[#e8cb7a]">Каталог косметики Flax 2027</h2>
            <p className="text-xs text-gray-300">Наличие и склады обновляются косметологом • Доставка по пятницам</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button onClick={() => setTierFilter('all')} className={`rounded-xl px-3 py-1.5 ${tierFilter === 'all' ? 'bg-[#d4af37] font-semibold text-[#06150f]' : 'glass-pill text-gray-200'}`}>Все</button>
            {PRICE_TIERS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTierFilter(t.id)}
                className={`rounded-xl px-3 py-1.5 ${tierFilter === t.id ? 'bg-[#d4af37] font-semibold text-[#06150f]' : 'glass-pill text-gray-200'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <button onClick={() => setStepFilter('all')} className={`rounded-full border px-3 py-1 ${stepFilter === 'all' ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#fff8e1]' : 'border-[#d4af37]/20 text-gray-400'}`}>Все этапы</button>
          {STEPS_ORDER.map((s) => (
            <button
              key={s}
              onClick={() => setStepFilter(s)}
              className={`rounded-full border px-3 py-1 ${stepFilter === s ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#fff8e1]' : 'border-[#d4af37]/20 text-gray-400'}`}
            >
              {STEP_LABELS[s] || s}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center text-sm text-gray-400">
          По выбранным фильтрам товаров пока нет.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => {
            const st = getStockByCity(stocksMap, p.id);
            const totalQty = st.gagra + st.gudauta + st.sukhum;
            const hasStockDoc = Boolean(stocksMap?.[p.id]);
            const qtyText = hasStockDoc
              ? `В наличии: ${totalQty} шт.`
              : `Базовое наличие: ${totalQty} шт.`;

            return (
              <div key={p.id} className="glass-card flex flex-col justify-between rounded-3xl p-4">
                <div>
                  <div className="relative mb-4 flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl border border-[#d4af37]/20 bg-[#04100b]">
                    {p.photoUrl ? (
                      <img src={p.photoUrl} alt={p.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center text-[#d4af37]/40">
                        <ImageIcon className="mb-1 h-8 w-8" />
                        <span className="text-[10px]">Фото скоро появится</span>
                      </div>
                    )}
                    <span className="absolute left-2.5 top-2.5 rounded-full border border-[#d4af37]/40 bg-[#06150f]/80 px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-[#e8cb7a]">
                      {PRICE_TIERS.find((t) => t.id === p.tier)?.label || p.tier}
                    </span>
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-[#d4af37]/80">
                    {STEP_LABELS[p.step] || p.step}
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-[#f5efe0]">{p.name}</h3>
                  {p.description && (
                    <p className="mt-1.5 text-xs leading-relaxed text-gray-300">{p.description}</p>
                  )}
                  <div className="mt-2.5 rounded-xl border border-[#d4af37]/15 bg-[#04100b]/60 px-2.5 py-1.5 text-[11px]">
                    <div className={totalQty > 0 ? 'font-semibold text-emerald-300' : 'text-red-300'}>
                      {qtyText}
                    </div>
                    <div className="flex items-start gap-1 text-gray-300">
                      <MapPin className="mt-0.5 h-3 w-3 flex-shrink-0 text-[#e8cb7a]" />
                      <span>Склад: {formatWarehouseLabel(st)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#d4af37]/15 pt-3">
                  <span className="text-lg font-bold text-[#e8cb7a]">{Number(p.price || 0).toLocaleString()} ₽</span>
                  {canAddToCart && (
                    <button
                      onClick={() => onAddToCart(p)}
                      disabled={hasStockDoc && totalQty <= 0}
                      className="btn-gold flex items-center space-x-1 rounded-full px-4 py-2 text-xs disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{hasStockDoc && totalQty <= 0 ? 'Нет' : 'В корзину'}</span>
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

/* --- КОРЗИНА КЛИЕНТА --- */
function CartModal({ cart, total, onUpdateQty, onRemove, onClear, onClose, onCheckout }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="glass-card relative flex max-h-[85vh] w-full max-w-lg flex-col rounded-3xl p-6">
        <button onClick={onClose} className="absolute right-4 top-4 text-gray-400 hover:text-white">
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-3 pr-8">
          <h3 className="text-xl font-bold text-[#e8cb7a]">Корзина</h3>
          {cart.length > 0 && (
            <button onClick={onClear} className="text-xs text-red-300 underline hover:text-red-200">
              Очистить всё
            </button>
          )}
        </div>

        <div className="my-4 flex-1 space-y-3 overflow-y-auto">
          {cart.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-400">Корзина пока пуста.</p>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#d4af37]/20 bg-[#06150f]/60 p-3">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-xl border border-[#d4af37]/20 bg-[#04100b]">
                    {item.photoUrl ? (
                      <img src={item.photoUrl} alt={item.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#d4af37]/40">
                        <ImageIcon className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#f5efe0]">{item.name}</div>
                    <div className="text-xs text-[#d4af37]">{Number(item.price || 0).toLocaleString()} ₽ × {item.qty}</div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button onClick={() => onUpdateQty(item.id, -1)} className="glass-pill rounded-lg p-1 text-[#e8cb7a]">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-5 text-center text-xs font-bold">{item.qty}</span>
                  <button onClick={() => onUpdateQty(item.id, 1)} className="glass-pill rounded-lg p-1 text-[#e8cb7a]">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => onRemove(item.id)} className="ml-1 rounded-lg p-1 text-red-400 hover:bg-red-950/50" title="Удалить">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="space-y-3 border-t border-[#d4af37]/20 pt-4">
            <div className="flex items-center justify-between text-base font-bold text-[#e8cb7a]">
              <span>Итого:</span>
              <span className="text-xl">{Number(total || 0).toLocaleString()} ₽</span>
            </div>
            <button onClick={onCheckout} className="btn-gold w-full rounded-full py-3 text-sm">
              Купить / Оформить доставку
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* --- 2. КВИЗ --- */
function QuizView({ step, total, question, selectedVal, onSelect, onPrev }) {
  const progress = Math.round(((step + 1) / total) * 100);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between text-xs text-[#d4af37]">
        <button onClick={onPrev} disabled={step === 0} className="inline-flex items-center space-x-1 disabled:opacity-30">
          <ChevronLeft className="h-4 w-4" />
          <span>Назад</span>
        </button>
        <span>Вопрос {step + 1} из {total}</span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-[#081e14]">
        <div className="h-full bg-gradient-to-r from-[#c9a24b] to-[#e8cb7a] transition-all duration-300" style={{ width: `${progress}%` }} />
      </div>

      <div className="glass-card space-y-6 rounded-3xl p-6 sm:p-8">
        <h2 className="text-xl font-bold text-[#f5efe0] sm:text-2xl">{question?.title}</h2>
        <div className="space-y-3">
          {question?.options.map((opt, idx) => {
            const isChosen = selectedVal === opt.val;
            return (
              <button
                key={idx}
                onClick={() => onSelect(opt.val)}
                className={`w-full rounded-2xl border p-4 text-left text-sm transition-all sm:text-base ${
                  isChosen
                    ? 'border-[#d4af37] bg-[#d4af37]/20 font-medium text-[#fff8e1]'
                    : 'border-[#d4af37]/20 bg-[#06150f]/60 text-gray-200 hover:border-[#d4af37]/50 hover:bg-[#d4af37]/10'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* --- 3. РЕЗУЛЬТАТЫ --- */
function ResultsView({ analysis, selectedTier, onSelectTier, onOpenDelivery, showCartButton, onAddSetToCart, onRetake }) {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="glass-card space-y-4 rounded-3xl p-6 text-center sm:p-8">
        <div className="glass-pill mx-auto inline-flex items-center space-x-1.5 rounded-full px-4 py-1 text-xs text-[#e8cb7a]">
          <CheckCircle2 className="h-4 w-4" />
          <span>Диагностика кожи завершена</span>
        </div>
        <h2 className="text-2xl font-bold text-[#f5efe0] sm:text-3xl">
          Ваш тип кожи: <span className="text-[#e8cb7a]">{analysis.skinType}</span>
        </h2>
        <p className="text-sm text-gray-300">
          Выберите ценовой сегмент — состав и итоговая цена пересчитаются автоматически:
        </p>

        <div className="grid grid-cols-3 gap-2 pt-2">
          {PRICE_TIERS.map((t) => {
            const active = selectedTier === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onSelectTier(t.id)}
                className={`rounded-2xl border px-3 py-3 text-xs font-semibold transition-all sm:text-sm ${
                  active
                    ? 'border-[#d4af37] bg-[#d4af37]/25 text-[#fff8e1] shadow-lg'
                    : 'border-[#d4af37]/20 bg-[#06150f]/60 text-gray-300 hover:border-[#d4af37]/50'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {analysis.warnings.length > 0 && (
        <div className="space-y-3">
          {analysis.warnings.map((w, i) => (
            <div key={i} className="flex items-start space-x-3 rounded-2xl border border-amber-500/30 bg-amber-950/20 p-4 text-xs text-amber-200 sm:text-sm">
              <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-[#e8cb7a]" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      <div className="glass-card space-y-4 rounded-3xl p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#e8cb7a]">Подобранный уход ({analysis.tierLabel}):</h3>
          <span className="text-xs text-gray-400">{analysis.products.length} средств</span>
        </div>
        <div className="divide-y divide-[#d4af37]/15">
          {analysis.products.map((p) => (
            <div key={p.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <div className="text-gray-100">{p.name}</div>
                <div className="text-[11px] uppercase tracking-wider text-[#d4af37]/80">{STEP_LABELS[p.step] || p.step}</div>
              </div>
              <span className="font-semibold text-[#f5efe0]">{Number(p.price).toLocaleString()} ₽</span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-[#d4af37]/30 pt-4 text-base font-bold text-[#e8cb7a]">
          <span>Итого к оплате:</span>
          <span className="text-xl">{analysis.totalSum.toLocaleString()} ₽</span>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button onClick={onOpenDelivery} className="btn-gold flex-1 rounded-full py-3.5 text-center text-sm font-semibold sm:text-base">
          Оформить заказ • {analysis.totalSum.toLocaleString()} ₽
        </button>
        {showCartButton && (
          <button onClick={onAddSetToCart} className="glass-pill rounded-full px-6 py-3.5 text-sm text-[#e8cb7a] hover:bg-[#d4af37]/20">
            Набор в корзину
          </button>
        )}
        <button onClick={onRetake} className="glass-pill rounded-full px-6 py-3.5 text-sm text-[#e8cb7a] hover:bg-[#d4af37]/20">
          Пройти тест заново
        </button>
      </div>
    </div>
  );
}

/* --- 4. АВТОРИЗАЦИЯ --- */
function AuthView({ onSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+7 ');
  const [isWhatsAppSame, setIsWhatsAppSame] = useState(true);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (isRegister) {
        const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
        const role = getRoleByEmail(normalizedEmail);
        const profile = { name, phone, isWhatsAppSame, email: normalizedEmail, role, createdAt: serverTimestamp() };
        await setDoc(doc(db, 'users', cred.user.uid), profile);
        onSuccess(cred.user, profile);
      } else {
        const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
        const snap = await getDoc(doc(db, 'users', cred.user.uid));
        onSuccess(cred.user, snap.exists() ? snap.data() : null);
      }
    } catch (err) {
      setError(err.message || 'Ошибка авторизации');
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="glass-card space-y-6 rounded-3xl p-6 sm:p-8">
        <h2 className="text-center text-xl font-bold text-[#e8cb7a] sm:text-2xl">
          {isRegister ? 'Регистрация в клубе Flax' : 'Вход в личный кабинет'}
        </h2>
        {error && <div className="rounded-xl bg-red-950/40 p-3 text-xs text-red-200">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <>
              <div>
                <label className="mb-1 block text-xs text-gray-300">Ваше Имя</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Анастасия" className="glass-input w-full rounded-xl px-4 py-2.5 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs text-gray-300">Телефон в Абхазии</label>
                <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+7 (940) 000-00-00" className="glass-input w-full rounded-xl px-4 py-2.5 text-sm" />
              </div>
              <label className="flex cursor-pointer items-center space-x-2 text-xs text-gray-300">
                <input type="checkbox" checked={isWhatsAppSame} onChange={(e) => setIsWhatsAppSame(e.target.checked)} className="rounded border-[#d4af37] text-[#d4af37] focus:ring-0" />
                <span>WhatsApp на этом же номере</span>
              </label>
            </>
          )}
          <div>
            <label className="mb-1 block text-xs text-gray-300">Электронная почта</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@example.com" className="glass-input w-full rounded-xl px-4 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-300">Пароль</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="glass-input w-full rounded-xl px-4 py-2.5 text-sm" />
          </div>
          <button type="submit" className="btn-gold w-full rounded-xl py-3 text-sm font-semibold">
            {isRegister ? 'Зарегистрироваться' : 'Войти'}
          </button>
        </form>
        <div className="text-center">
          <button onClick={() => setIsRegister(!isRegister)} className="text-xs text-[#d4af37] underline hover:text-[#f5efe0]">
            {isRegister ? 'Уже есть профиль? Войти' : 'Нет аккаунта? Зарегистрироваться'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* --- 5. МОДАЛКА ДОСТАВКИ --- */
function DeliveryModal({ payload, user, userProfile, onProfileSaved, onClose, onSuccess, onError }) {
  const [name, setName] = useState(userProfile?.name || user?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '+7 ');
  const [isWhatsAppSame, setIsWhatsAppSame] = useState(userProfile?.isWhatsAppSame ?? true);
  const [city, setCity] = useState(payload?.preferredCity || userProfile?.city || 'sukhum');
  const [address, setAddress] = useState(userProfile?.address || '');
  const [slot, setSlot] = useState(userProfile?.fridaySlot || '14:00 - 18:00');
  const [paymentMethod, setPaymentMethod] = useState(userProfile?.paymentMethod || 'cash');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setName((prev) => prev || userProfile.name || '');
      setPhone((prev) => (prev && prev !== '+7 ' ? prev : userProfile.phone || '+7 '));
      setIsWhatsAppSame(userProfile.isWhatsAppSame ?? true);
      setAddress((prev) => prev || userProfile.address || '');
      if (userProfile.city && !payload?.preferredCity) setCity(userProfile.city);
    }
  }, [userProfile, payload?.preferredCity]);

  const handleOrder = async (e) => {
    e.preventDefault();
    setLoading(true);
    const orderId = 'ORD-' + Date.now();
    const orderData = {
      orderId,
      userId: user?.uid || 'guest',
      email: (user?.email || '').trim().toLowerCase(),
      name,
      phone,
      isWhatsAppSame,
      city,
      address,
      fridaySlot: slot,
      paymentMethod,
      priceTier: payload?.tier || 'mid',
      set: payload?.recommendedSet || 'Средний уход',
      skinType: payload?.skinType || 'Не указан',
      items: (payload?.products || []).map((p) => ({
        id: p.id,
        name: p.name,
        price: Number(p.price) || 0,
        qty: Math.max(1, Number(p.qty) || 1),
        step: p.step || '',
        tier: p.tier || 'mid',
      })),
      totalSum: Number(payload?.totalSum) || 0,
      status: 'pending',
      rejectReason: '',
      cosmetologistComment: '',
      messages: [],
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'orders', orderId), orderData);
      if (user?.uid) {
        const savedProfile = { name, phone, isWhatsAppSame, city, address, fridaySlot: slot, paymentMethod };
        await setDoc(doc(db, 'users', user.uid), savedProfile, { merge: true });
        onProfileSaved?.(savedProfile);
      }
      setLoading(false);
      onSuccess(orderId, payload?.source);
    } catch (err) {
      console.error('Order save error:', err);
      setLoading(false);
      onError?.(`Не удалось сохранить заказ в базе: ${err.code || err.message}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="glass-card relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6 sm:p-8">
        <button onClick={onClose} className="absolute right-4 top-4 text-gray-400 hover:text-white">✕</button>
        <h3 className="text-xl font-bold text-[#e8cb7a]">Пятничная доставка по Абхазии</h3>
        <p className="mt-1 text-xs text-gray-300">
          {payload?.recommendedSet} • Итого: <strong className="text-[#f5efe0]">{Number(payload?.totalSum || 0).toLocaleString()} ₽</strong>
        </p>

        <form onSubmit={handleOrder} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs text-gray-300">Имя получателя</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Анастасия" className="glass-input w-full rounded-xl px-4 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-300">Контактный телефон</label>
            <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+7 (940) 000-00-00" className="glass-input w-full rounded-xl px-4 py-2.5 text-sm" />
          </div>
          <label className="flex cursor-pointer items-center space-x-2 text-xs text-gray-300">
            <input type="checkbox" checked={isWhatsAppSame} onChange={(e) => setIsWhatsAppSame(e.target.checked)} className="rounded border-[#d4af37] text-[#d4af37] focus:ring-0" />
            <span>WhatsApp на этом же номере</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-gray-300">Город доставки</label>
              <select value={city} onChange={(e) => setCity(e.target.value)} className="glass-input w-full rounded-xl bg-[#06150f] px-3 py-2 text-sm">
                <option value="gagra">Гагра</option>
                <option value="gudauta">Гудаута</option>
                <option value="sukhum">Сухум</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-gray-300">Слот в пятницу</label>
              <select value={slot} onChange={(e) => setSlot(e.target.value)} className="glass-input w-full rounded-xl bg-[#06150f] px-3 py-2 text-sm">
                <option value="10:00 - 14:00">10:00 - 14:00</option>
                <option value="14:00 - 18:00">14:00 - 18:00</option>
                <option value="18:00 - 21:00">18:00 - 21:00</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-300">Точный адрес или ориентир</label>
            <input type="text" required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="пр-т Аиааира 45, кв 12" className="glass-input w-full rounded-xl px-4 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-300">Способ оплаты</label>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setPaymentMethod('cash')} className={`rounded-xl border p-2.5 text-xs font-semibold ${paymentMethod === 'cash' ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#fff8e1]' : 'border-gray-700 bg-black/30 text-gray-300'}`}>
                Наличными курьеру
              </button>
              <button type="button" onClick={() => setPaymentMethod('transfer')} className={`rounded-xl border p-2.5 text-xs font-semibold ${paymentMethod === 'transfer' ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#fff8e1]' : 'border-gray-700 bg-black/30 text-gray-300'}`}>
                Онлайн-перевод
              </button>
            </div>
          </div>
          <div className="border-t border-[#d4af37]/20 pt-4">
            <button type="submit" disabled={loading} className="btn-gold w-full rounded-xl py-3 text-sm font-semibold">
              {loading ? 'Регистрация...' : `Подтвердить заказ • ${Number(payload?.totalSum || 0).toLocaleString()} ₽`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* --- РАЗДЕЛ «ЧАТЫ» --- */
function ChatsListView({ orders, role, onOpenChat }) {
  const threads = useMemo(() => {
    return [...orders].sort((a, b) => {
      const aMsgs = Array.isArray(a.messages) ? a.messages : [];
      const bMsgs = Array.isArray(b.messages) ? b.messages : [];
      const aTime = aMsgs[aMsgs.length - 1]?.createdAt || a.createdAt || '';
      const bTime = bMsgs[bMsgs.length - 1]?.createdAt || b.createdAt || '';
      return bTime.localeCompare(aTime);
    });
  }, [orders]);

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-6">
        <h2 className="text-xl font-bold text-[#e8cb7a]">Чаты с клиентами</h2>
        <p className="text-xs text-gray-300">
          {role === 'cosmetologist' ? 'Выберите клиента, чтобы продолжить переписку по заказу' : 'Ваши диалоги с косметологом по заказам'}
        </p>
      </div>
      <div className="glass-card divide-y divide-[#d4af37]/20 rounded-3xl p-6">
        {threads.length === 0 ? (
          <p className="py-6 text-center text-xs text-gray-400">Пока нет активных диалогов.</p>
        ) : (
          threads.map((o) => {
            const msgs = Array.isArray(o.messages) ? o.messages : [];
            const lastMsg = msgs[msgs.length - 1]?.text || o.cosmetologistComment || 'Сообщений пока нет';
            return (
              <button key={o.id} onClick={() => onOpenChat(o.id)} className="flex w-full items-center justify-between gap-4 py-4 text-left first:pt-0 last:pb-0 hover:opacity-90">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="truncate font-bold text-[#e8cb7a]">{o.name || o.email}</span>
                    <span className="text-xs text-gray-400">{o.orderId}</span>
                  </div>
                  <p className="truncate text-xs text-gray-300">{lastMsg}</p>
                </div>
                <span className="glass-pill flex-shrink-0 rounded-full px-3 py-1 text-xs text-[#e8cb7a]">
                  Чат ({Math.max(msgs.length, o.cosmetologistComment ? 1 : 0)})
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

/* --- МОДАЛКА ДИАЛОГА --- */
function OrderChatModal({ order, senderRole, onClose, notify }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const messages = useMemo(() => {
    const list = Array.isArray(order.messages) ? [...order.messages] : [];
    if (list.length === 0 && order.cosmetologistComment) {
      list.push({ id: 'legacy-comment', sender: 'cosmetologist', text: order.cosmetologistComment, createdAt: order.createdAt || '' });
    }
    return list;
  }, [order]);

  const handleSend = async (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    setSending(true);
    const msgObj = { id: `msg-${Date.now()}`, sender: senderRole, text: clean, createdAt: new Date().toISOString() };
    const patch = { messages: arrayUnion(msgObj) };
    if (senderRole === 'cosmetologist') patch.cosmetologistComment = clean;

    try {
      await updateDoc(doc(db, 'orders', order.id), patch);
      setText('');
    } catch (err) {
      notify(`Ошибка отправки: ${err.code || err.message}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="glass-card flex max-h-[85vh] w-full max-w-lg flex-col rounded-3xl p-6">
        <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-3">
          <div>
            <h3 className="text-base font-bold text-[#e8cb7a]">Диалог по заказу {order.orderId}</h3>
            <p className="text-xs text-gray-300">{order.name} • {order.set}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X className="h-5 w-5" /></button>
        </div>

        <div className="my-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <p className="py-8 text-center text-xs text-gray-400">Сообщений пока нет.</p>
          ) : (
            messages.map((m) => {
              const isCosm = m.sender === 'cosmetologist';
              return (
                <div key={m.id} className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs ${isCosm ? 'border border-[#d4af37]/40 bg-[#d4af37]/20 text-[#fff8e1]' : 'ml-auto border border-emerald-700/40 bg-[#06150f]/90 text-gray-100'}`}>
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#e8cb7a]">
                    {isCosm ? 'Косметолог' : 'Клиент'}
                  </div>
                  <div className="leading-relaxed">{m.text}</div>
                </div>
              );
            })
          )}
        </div>

        <form onSubmit={handleSend} className="flex space-x-2 border-t border-[#d4af37]/20 pt-3">
          <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder={senderRole === 'cosmetologist' ? 'Написать совет клиенту...' : 'Ответить косметологу...'} className="glass-input flex-1 rounded-xl px-3.5 py-2 text-xs sm:text-sm" />
          <button type="submit" disabled={sending || !text.trim()} className="btn-gold flex items-center space-x-1 rounded-xl px-4 py-2 text-xs disabled:opacity-50">
            <Send className="h-4 w-4" />
            <span>Отправить</span>
          </button>
        </form>
      </div>
    </div>
  );
}

/* --- 6. КАБИНЕТ КЛИЕНТА --- */
function ClientCabinetView({ user, orders, onReorder, onOpenChat }) {
  return (
    <div className="space-y-6">
      <div className="glass-card flex items-center justify-between rounded-3xl p-6">
        <div>
          <h2 className="text-xl font-bold text-[#e8cb7a]">Личный кабинет клиента</h2>
          <p className="text-xs text-gray-300">{user?.email || 'Пользователь клуба'}</p>
        </div>
        <span className="glass-pill rounded-full px-3 py-1 text-xs text-[#d4af37]">Новогодний статус: Gold</span>
      </div>

      <div className="glass-card space-y-4 rounded-3xl p-6">
        <h3 className="text-lg font-bold text-[#f5efe0]">История ваших заказов:</h3>
        {orders.length === 0 ? (
          <p className="text-xs text-gray-400">У вас пока нет оформленных заказов.</p>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => {
              const msgCount = Array.isArray(o.messages) ? o.messages.length : 0;
              const hasAdvice = Boolean(o.cosmetologistComment) || msgCount > 0;
              return (
                <div key={o.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-[#d4af37]/20 bg-[#06150f]/60 p-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#e8cb7a]">{o.set}</span>
                      <span className="text-xs text-gray-400">({o.orderId})</span>
                      <span className="rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2 py-0.5 text-[10px] text-[#e8cb7a]">
                        {STATUS_LABELS[o.status] || o.status}
                      </span>
                    </div>
                    <div className="text-xs text-gray-300">
                      {o.city?.toUpperCase()} • {o.fridaySlot} • {Number(o.totalSum || 0).toLocaleString()} ₽
                    </div>
                    {Array.isArray(o.items) && o.items.length > 0 && (
                      <div className="text-[11px] text-gray-400">
                        Состав: {o.items.map((i) => `${i.name}${i.qty > 1 ? ` ×${i.qty}` : ''} (${i.price} ₽)`).join(', ')}
                      </div>
                    )}
                    {o.cosmetologistComment && (
                      <div className="text-xs italic text-[#d4af37]">Совет косметолога: {o.cosmetologistComment}</div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button onClick={() => onOpenChat(o.id)} className="glass-pill flex items-center space-x-1.5 rounded-full px-3.5 py-1.5 text-xs text-[#e8cb7a] hover:bg-[#d4af37]/20">
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>{hasAdvice ? `Диалог (${Math.max(msgCount, 1)})` : 'Чат'}</span>
                    </button>
                    <button onClick={() => onReorder(o)} className="btn-gold flex items-center space-x-1.5 rounded-full px-4 py-1.5 text-xs font-semibold">
                      <RefreshCw className="h-3 w-3" />
                      <span>Повторить заказ</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* --- 7. ПАНЕЛЬ КОСМЕТОЛОГА (ИНЛАЙН-РЕДАКТИРОВАНИЕ + ФОТО ИЗ ПАМЯТИ ТЕЛЕФОНА + СКЛАДЫ) --- */
const EMPTY_NEW_PRODUCT = {
  name: '',
  price: '',
  step: 'cream',
  tier: 'mid',
  description: '',
  photoUrl: '',
  gagra: 5,
  gudauta: 5,
  sukhum: 5,
  visible: true,
};

function CosmetologistView({ orders, catalog, stocksMap, onOpenChat, notify }) {
  const [filter, setFilter] = useState('all');
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState('');
  const [seeding, setSeeding] = useState(false);

  const [newFormOpen, setNewFormOpen] = useState(false);
  const [newProd, setNewProd] = useState(EMPTY_NEW_PRODUCT);
  const [newSaving, setNewSaving] = useState(false);

  const filteredOrders = useMemo(() => {
    let list = [...orders];
    if (filter === 'pending') list = list.filter((o) => o.status === 'pending');
    if (filter === 'rejected') list = list.filter((o) => o.status === 'rejected');
    return list.sort((a, b) => (a.status === 'rejected' ? -1 : 1));
  }, [orders, filter]);

  const getDraft = (p) => {
    const existing = drafts[p.id];
    const st = getStockByCity(stocksMap, p.id);
    return {
      name: existing?.name ?? p.name,
      price: existing?.price ?? p.price,
      step: existing?.step ?? p.step ?? 'cream',
      tier: existing?.tier ?? p.tier ?? 'mid',
      description: existing?.description ?? p.description ?? '',
      photoUrl: existing?.photoUrl ?? p.photoUrl ?? '',
      visible: existing?.visible ?? (p.visible !== false),
      gagra: existing?.gagra ?? st.gagra,
      gudauta: existing?.gudauta ?? st.gudauta,
      sukhum: existing?.sukhum ?? st.sukhum,
    };
  };

  const patchDraft = (id, p, patch) => {
    setDrafts((prev) => ({ ...prev, [id]: { ...getDraft(p), ...patch } }));
  };

  const handlePhotoFile = async (e, onDone) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      onDone(dataUrl);
      notify('Фото сжато и готово к сохранению');
    } catch (err) {
      notify(err.message || 'Ошибка загрузки фото');
    }
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      INITIAL_CATALOG.forEach((p) => {
        batch.set(doc(db, 'products', p.id), p, { merge: true });
        batch.set(doc(db, 'product_stocks', p.id), {
          stocks: INITIAL_STOCKS[p.id] || { gagra: 0, gudauta: 0, sukhum: 0 },
          updatedAt: new Date().toISOString(),
        });
      });
      await batch.commit();
      notify('Каталог и склады синхронизированы');
    } catch (e) {
      notify(`Ошибка синхронизации: ${e.code || e.message}`);
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    if (!newProd.name.trim()) return;
    setNewSaving(true);
    const prodId = `prod_custom_${Date.now()}`;
    const data = {
      id: prodId,
      name: newProd.name.trim(),
      price: Math.max(0, Number(newProd.price) || 0),
      step: newProd.step || 'cream',
      tier: newProd.tier || 'mid',
      description: (newProd.description || '').trim(),
      photoUrl: (newProd.photoUrl || '').trim(),
      visible: newProd.visible !== false,
    };
    const stocks = {
      gagra: Math.max(0, Number(newProd.gagra) || 0),
      gudauta: Math.max(0, Number(newProd.gudauta) || 0),
      sukhum: Math.max(0, Number(newProd.sukhum) || 0),
    };
    try {
      await setDoc(doc(db, 'products', prodId), data, { merge: true });
      await setDoc(doc(db, 'product_stocks', prodId), { stocks, updatedAt: new Date().toISOString() }, { merge: true });
      setNewProd(EMPTY_NEW_PRODUCT);
      setNewFormOpen(false);
      notify('Новый товар добавлен в каталог');
    } catch (err) {
      notify(`Ошибка добавления: ${err.code || err.message}`);
    } finally {
      setNewSaving(false);
    }
  };

  const handleDeleteProduct = async (p) => {
    if (!window.confirm(`Удалить «${p.name}» из каталога?`)) return;
    try {
      await deleteDoc(doc(db, 'products', p.id));
      try {
        await deleteDoc(doc(db, 'product_stocks', p.id));
      } catch {}
      notify(`Удалено: ${p.name}`);
    } catch (err) {
      notify(`Ошибка удаления: ${err.code || err.message}`);
    }
  };

  const handleSaveProduct = async (p) => {
    const d = getDraft(p);
    setSavingId(p.id);
    try {
      await setDoc(
        doc(db, 'products', p.id),
        {
          name: String(d.name).trim() || p.name,
          price: Math.max(0, Number(d.price) || 0),
          step: d.step,
          tier: d.tier,
          description: String(d.description || '').trim(),
          photoUrl: String(d.photoUrl || '').trim(),
          visible: Boolean(d.visible),
        },
        { merge: true }
      );
      await setDoc(
        doc(db, 'product_stocks', p.id),
        {
          stocks: {
            gagra: Math.max(0, Number(d.gagra) || 0),
            gudauta: Math.max(0, Number(d.gudauta) || 0),
            sukhum: Math.max(0, Number(d.sukhum) || 0),
          },
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      notify(`Сохранено: ${d.name}`);
    } catch (e) {
      notify(`Ошибка сохранения: ${e.code || e.message}`);
    } finally {
      setSavingId('');
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm('Удалить из базы завершённые и отклонённые заказы?')) return;
    const targets = orders.filter((o) => o.status === 'completed' || o.status === 'rejected');
    try {
      await Promise.all(targets.map((o) => deleteDoc(doc(db, 'orders', o.id))));
      notify(`Удалено заказов: ${targets.length}`);
    } catch (e) {
      notify(`Ошибка очистки: ${e.code || e.message}`);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-[#e8cb7a]">Экспертная панель косметолога</h2>
          <p className="text-xs text-gray-300">Редактирование прямо в каталоге, фото с телефона и остатки по складам</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setNewFormOpen((v) => !v)}
            className="btn-gold flex items-center space-x-1 rounded-xl px-3.5 py-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{newFormOpen ? 'Скрыть форму' : 'Добавить товар'}</span>
          </button>
          <button onClick={handleSeedCatalog} disabled={seeding} className="glass-pill flex items-center space-x-1 rounded-xl px-3 py-1.5 text-xs text-[#e8cb7a]">
            <Package className="h-3.5 w-3.5" />
            <span>{seeding ? 'Загрузка...' : 'Синхронизировать базу'}</span>
          </button>
          <button onClick={() => setFilter('all')} className={`rounded-xl px-3 py-1.5 text-xs ${filter === 'all' ? 'bg-[#d4af37] font-semibold text-black' : 'glass-pill text-gray-300'}`}>Все</button>
          <button onClick={() => setFilter('pending')} className={`rounded-xl px-3 py-1.5 text-xs ${filter === 'pending' ? 'bg-[#d4af37] font-semibold text-black' : 'glass-pill text-gray-300'}`}>Ожидают</button>
          <button onClick={() => setFilter('rejected')} className={`rounded-xl px-3 py-1.5 text-xs ${filter === 'rejected' ? 'bg-red-800 font-semibold text-white' : 'glass-pill text-gray-300'}`}>Не подошло</button>
          <button onClick={handleClearHistory} className="rounded-xl border border-red-500/30 p-1.5 text-red-300 hover:bg-red-950/30" title="Очистить историю">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {newFormOpen && (
        <form onSubmit={handleCreateProduct} className="glass-card space-y-3 rounded-3xl border-[#d4af37]/60 p-6 text-xs">
          <h3 className="text-base font-bold text-[#e8cb7a]">Новый товар в каталоге</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input type="text" required value={newProd.name} onChange={(e) => setNewProd({ ...newProd, name: e.target.value })} placeholder="Название товара" className="glass-input rounded-xl px-3.5 py-2.5" />
            <input type="number" required min={0} value={newProd.price} onChange={(e) => setNewProd({ ...newProd, price: e.target.value })} placeholder="Цена (₽)" className="glass-input rounded-xl px-3.5 py-2.5" />
            <select value={newProd.step} onChange={(e) => setNewProd({ ...newProd, step: e.target.value })} className="glass-input rounded-xl bg-[#06150f] px-3.5 py-2.5">
              {STEPS_ORDER.map((s) => <option key={s} value={s}>{STEP_LABELS[s]}</option>)}
            </select>
            <select value={newProd.tier} onChange={(e) => setNewProd({ ...newProd, tier: e.target.value })} className="glass-input rounded-xl bg-[#06150f] px-3.5 py-2.5">
              <option value="budget">Бюджетный</option>
              <option value="mid">Средний</option>
              <option value="premium">Дорогой (Royal)</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="glass-pill flex cursor-pointer items-center space-x-2 rounded-xl px-4 py-2.5 text-[#e8cb7a] hover:bg-[#d4af37]/20">
              <Upload className="h-4 w-4" />
              <span>Фото из памяти телефона</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoFile(e, (url) => setNewProd({ ...newProd, photoUrl: url }))} />
            </label>
            {newProd.photoUrl && (
              <img src={newProd.photoUrl} alt="Превью" className="h-12 w-12 rounded-xl border border-[#d4af37]/40 object-cover" />
            )}
          </div>
          <textarea rows={2} value={newProd.description} onChange={(e) => setNewProd({ ...newProd, description: e.target.value })} placeholder="Описание товара" className="glass-input w-full rounded-xl px-3.5 py-2.5" />
          <div className="grid grid-cols-3 gap-2">
            <label className="flex items-center justify-between rounded-xl border border-[#d4af37]/20 bg-black/30 px-3 py-1.5">
              <span>Гагра:</span>
              <input type="number" min={0} value={newProd.gagra} onChange={(e) => setNewProd({ ...newProd, gagra: e.target.value })} className="w-14 bg-transparent text-right font-bold text-[#e8cb7a]" />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-[#d4af37]/20 bg-black/30 px-3 py-1.5">
              <span>Гудаута:</span>
              <input type="number" min={0} value={newProd.gudauta} onChange={(e) => setNewProd({ ...newProd, gudauta: e.target.value })} className="w-14 bg-transparent text-right font-bold text-[#e8cb7a]" />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-[#d4af37]/20 bg-black/30 px-3 py-1.5">
              <span>Сухум:</span>
              <input type="number" min={0} value={newProd.sukhum} onChange={(e) => setNewProd({ ...newProd, sukhum: e.target.value })} className="w-14 bg-transparent text-right font-bold text-[#e8cb7a]" />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setNewFormOpen(false)} className="glass-pill rounded-xl px-4 py-2 text-gray-300">Отмена</button>
            <button type="submit" disabled={newSaving} className="btn-gold rounded-xl px-5 py-2">{newSaving ? 'Сохранение...' : 'Сохранить товар'}</button>
          </div>
        </form>
      )}

      <div className="glass-card divide-y divide-[#d4af37]/20 rounded-3xl p-6">
        {filteredOrders.length === 0 ? (
          <p className="py-4 text-center text-xs text-gray-400">Нет заказов в данной выборке</p>
        ) : (
          filteredOrders.map((o) => {
            const msgCount = Array.isArray(o.messages) ? o.messages.length : 0;
            return (
              <div key={o.id} className="space-y-3 py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-[#e8cb7a]">{o.name}</span> <span className="text-xs text-gray-400">({o.phone})</span>
                    <div className="text-xs text-gray-300">Набор: {o.set} • {Number(o.totalSum || 0).toLocaleString()} ₽ • {o.city?.toUpperCase()} • {o.fridaySlot}</div>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${o.status === 'rejected' ? 'border border-red-700 bg-red-950 text-red-200' : 'border border-emerald-700 bg-emerald-950 text-emerald-200'}`}>
                    {STATUS_LABELS[o.status] || o.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="italic text-gray-400">
                    {o.cosmetologistComment ? `Последний совет: ${o.cosmetologistComment}` : 'Диалог ещё не начат'}
                  </span>
                  <button onClick={() => onOpenChat(o.id)} className="glass-pill flex items-center space-x-1 rounded-full px-3 py-1 text-[#e8cb7a] hover:bg-[#d4af37]/20">
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>{msgCount > 0 ? `Открыть чат (${msgCount})` : '+ Дать совет / Чат'}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="glass-card space-y-4 rounded-3xl p-6">
        <h3 className="text-lg font-bold text-[#e8cb7a]">Каталог препаратов (редактирование прямо здесь):</h3>
        <div className="space-y-4">
          {catalog.map((p) => {
            const d = getDraft(p);
            const totalQty = (Number(d.gagra) || 0) + (Number(d.gudauta) || 0) + (Number(d.sukhum) || 0);
            return (
              <div key={p.id} className="space-y-3 rounded-2xl border border-[#d4af37]/20 bg-[#06150f]/60 p-4 text-xs">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="h-20 w-20 overflow-hidden rounded-xl border border-[#d4af37]/30 bg-[#04100b]">
                      {d.photoUrl ? (
                        <img src={d.photoUrl} alt={d.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#d4af37]/40">
                          <ImageIcon className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <label className="glass-pill flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10px] text-[#e8cb7a] hover:bg-[#d4af37]/20">
                      <Upload className="h-3 w-3" />
                      <span>Фото</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoFile(e, (url) => patchDraft(p.id, p, { photoUrl: url }))} />
                    </label>
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                      <input
                        type="text"
                        value={d.name}
                        onChange={(e) => patchDraft(p.id, p, { name: e.target.value })}
                        className="glass-input rounded-xl px-3 py-2 sm:col-span-5"
                        placeholder="Название препарата"
                      />
                      <input
                        type="number"
                        min={0}
                        value={d.price}
                        onChange={(e) => patchDraft(p.id, p, { price: e.target.value })}
                        className="glass-input rounded-xl px-3 py-2 sm:col-span-2"
                        placeholder="Цена ₽"
                      />
                      <select
                        value={d.tier}
                        onChange={(e) => patchDraft(p.id, p, { tier: e.target.value })}
                        className="glass-input rounded-xl bg-[#06150f] px-2.5 py-2 sm:col-span-2"
                      >
                        <option value="budget">Бюджетный</option>
                        <option value="mid">Средний</option>
                        <option value="premium">Дорогой</option>
                      </select>
                      <div className="flex items-center justify-end gap-1.5 sm:col-span-3">
                        <button
                          type="button"
                          onClick={() => patchDraft(p.id, p, { visible: !d.visible })}
                          className="glass-pill rounded-xl p-2 text-[#e8cb7a]"
                          title={d.visible ? 'Виден клиентам' : 'Скрыт'}
                        >
                          {d.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-gray-400" />}
                        </button>
                        <button
                          type="button"
                          disabled={savingId === p.id}
                          onClick={() => handleSaveProduct(p)}
                          className="btn-gold flex items-center space-x-1 rounded-xl px-2.5 py-2"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>{savingId === p.id ? '...' : 'Сохранить'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          className="rounded-xl border border-red-700/40 bg-red-950/40 p-2 text-red-300 hover:bg-red-900/60"
                          title="Удалить товар"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={d.description}
                      onChange={(e) => patchDraft(p.id, p, { description: e.target.value })}
                      className="glass-input w-full rounded-xl px-3 py-1.5 text-xs"
                      placeholder="Описание товара (видно клиенту в каталоге)"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-4">
                  <div className="flex items-center justify-between rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/10 px-3 py-1.5 font-semibold text-[#e8cb7a]">
                    <span>Всего шт.:</span>
                    <span>{totalQty}</span>
                  </div>
                  <label className="flex items-center justify-between rounded-xl border border-[#d4af37]/15 bg-black/30 px-3 py-1.5">
                    <span className="text-gray-300">Склад Гагра:</span>
                    <input type="number" min={0} value={d.gagra} onChange={(e) => patchDraft(p.id, p, { gagra: e.target.value })} className="w-14 bg-transparent text-right font-bold text-[#e8cb7a] focus:outline-none" />
                  </label>
                  <label className="flex items-center justify-between rounded-xl border border-[#d4af37]/15 bg-black/30 px-3 py-1.5">
                    <span className="text-gray-300">Склад Гудаута:</span>
                    <input type="number" min={0} value={d.gudauta} onChange={(e) => patchDraft(p.id, p, { gudauta: e.target.value })} className="w-14 bg-transparent text-right font-bold text-[#e8cb7a] focus:outline-none" />
                  </label>
                  <label className="flex items-center justify-between rounded-xl border border-[#d4af37]/15 bg-black/30 px-3 py-1.5">
                    <span className="text-gray-300">Склад Сухум:</span>
                    <input type="number" min={0} value={d.sukhum} onChange={(e) => patchDraft(p.id, p, { sukhum: e.target.value })} className="w-14 bg-transparent text-right font-bold text-[#e8cb7a] focus:outline-none" />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* --- 8. ПАНЕЛЬ КУРЬЕРА И АДМИНИСТРАТОРА (БЕЗ КАТАЛОГА И КОРЗИНЫ, ОДОБРЕНИЕ И МАРШРУТ) --- */
function CourierAdminView({ orders, stocksMap, notify }) {
  const [slotFilter, setSlotFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const stats = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'rejected');
    const totalRevenue = activeOrders.reduce((sum, o) => sum + (Number(o.totalSum) || 0), 0);
    const deliverySum = activeOrders.length * 350;
    return { count: activeOrders.length, revenue: totalRevenue, profit: totalRevenue - deliverySum };
  }, [orders]);

  const cityGroups = useMemo(() => {
    const filterList = orders.filter((o) => {
      if (slotFilter !== 'all' && o.fridaySlot !== slotFilter) return false;
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      return true;
    });
    return {
      gagra: filterList.filter((o) => o.city === 'gagra'),
      gudauta: filterList.filter((o) => o.city === 'gudauta'),
      sukhum: filterList.filter((o) => o.city === 'sukhum'),
    };
  }, [orders, slotFilter, statusFilter]);

  const handleCopyAddress = (addr, phone) => {
    navigator.clipboard?.writeText(`${addr}, тел: ${phone}`);
    notify('Адрес и телефон скопированы в буфер');
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: newStatus });
      notify(newStatus === 'approved' ? 'Заказ одобрен в доставку' : 'Статус заказа обновлён');
    } catch (e) {
      notify(`Ошибка обновления: ${e.code || e.message}`);
    }
  };

  const handleClearDelivered = async () => {
    if (!window.confirm('Удалить из базы все доставленные заказы?')) return;
    const delivered = orders.filter((o) => o.status === 'completed');
    try {
      await Promise.all(delivered.map((o) => deleteDoc(doc(db, 'orders', o.id))));
      notify(`Удалено доставленных заказов: ${delivered.length}`);
    } catch (e) {
      notify(`Ошибка очистки: ${e.code || e.message}`);
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-card rounded-3xl p-5">
          <div className="text-xs text-gray-300">Заказов в работе</div>
          <div className="mt-1 text-2xl font-bold text-[#f5efe0]">{stats.count}</div>
        </div>
        <div className="glass-card rounded-3xl p-5">
          <div className="text-xs text-gray-300">Выручка (текущий месяц)</div>
          <div className="mt-1 text-2xl font-bold text-[#e8cb7a]">{stats.revenue.toLocaleString()} ₽</div>
        </div>
        <div className="glass-card rounded-3xl p-5">
          <div className="text-xs text-gray-300">Чистая прибыль Flax</div>
          <div className="mt-1 text-2xl font-bold text-[#e8cb7a]">{stats.profit.toLocaleString()} ₽</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-gray-300">Статус:</span>
          {[
            { id: 'all', label: 'Все' },
            { id: 'pending', label: 'Новые' },
            { id: 'approved', label: 'Одобрены' },
            { id: 'completed', label: 'Доставлены' },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => setStatusFilter(s.id)}
              className={`rounded-xl px-3 py-1.5 ${statusFilter === s.id ? 'bg-[#d4af37] font-semibold text-[#06150f]' : 'glass-pill text-gray-300'}`}
            >
              {s.label}
            </button>
          ))}
          <select value={slotFilter} onChange={(e) => setSlotFilter(e.target.value)} className="glass-input rounded-xl bg-[#06150f] px-2.5 py-1.5 text-xs">
            <option value="all">Все слоты</option>
            <option value="10:00 - 14:00">10:00 - 14:00</option>
            <option value="14:00 - 18:00">14:00 - 18:00</option>
            <option value="18:00 - 21:00">18:00 - 21:00</option>
          </select>
        </div>
        <button onClick={handleClearDelivered} className="glass-pill rounded-full px-4 py-1.5 text-xs text-red-300 hover:bg-red-950/40">
          Очистить доставленные
        </button>
      </div>

      <div className="space-y-6">
        {['gagra', 'gudauta', 'sukhum'].map((cKey) => {
          const list = cityGroups[cKey];
          const cTitle = cKey === 'gagra' ? '1. Гагра' : cKey === 'gudauta' ? '2. Гудаута' : '3. Сухум';
          return (
            <div key={cKey} className="glass-card rounded-3xl p-6">
              <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-3">
                <h3 className="text-base font-bold text-[#e8cb7a]">
                  {cTitle} <span className="text-xs text-gray-400">({list.length} заказов)</span>
                </h3>
                <span className="text-xs text-[#d4af37]">Пятничный забор</span>
              </div>
              {list.length === 0 ? (
                <p className="py-4 text-xs text-gray-400">Нет запланированных доставок</p>
              ) : (
                <div className="divide-y divide-[#d4af37]/10 pt-2">
                  {list.map((item) => {
                    const itemsList = Array.isArray(item.items) ? item.items : [];
                    return (
                      <div key={item.id} className="flex flex-col justify-between gap-3 py-4 text-xs lg:flex-row lg:items-center">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#f5efe0]">{item.name}</span>
                            <span className="text-gray-300">• {item.phone}</span>
                            {item.isWhatsAppSame && <span className="text-[10px] text-emerald-400">[WA]</span>}
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              item.status === 'approved'
                                ? 'border border-amber-400/50 bg-amber-950/60 text-amber-200'
                                : item.status === 'completed'
                                  ? 'border border-emerald-700 bg-emerald-950 text-emerald-200'
                                  : item.status === 'rejected'
                                    ? 'border border-red-700 bg-red-950 text-red-200'
                                    : 'border border-[#d4af37]/40 bg-[#d4af37]/15 text-[#e8cb7a]'
                            }`}>
                              {STATUS_LABELS[item.status] || item.status}
                            </span>
                          </div>

                          <div className="font-medium text-[#e8cb7a]">
                            Куда везти: {cTitle.replace(/^\d+\.\s*/, '')}, {item.address} ({item.fridaySlot})
                          </div>

                          {itemsList.length > 0 && (
                            <div className="rounded-xl border border-[#d4af37]/15 bg-black/30 px-3 py-2 text-gray-200">
                              <div className="mb-1 text-[10px] uppercase tracking-wider text-[#d4af37]">Что везти:</div>
                              <ul className="space-y-0.5">
                                {itemsList.map((prod, idx) => {
                                  const st = getStockByCity(stocksMap, prod.id);
                                  const cityStock = st[cKey] ?? 0;
                                  return (
                                    <li key={`${prod.id || idx}-${idx}`}>
                                      • {prod.name} — <strong>{prod.qty || 1} шт.</strong> ({Number(prod.price || 0).toLocaleString()} ₽)
                                      <span className="ml-1.5 text-[11px] text-gray-400">
                                        [склад {cKey}: {cityStock} шт. / всего: {formatWarehouseLabel(st)}]
                                      </span>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          )}

                          <div className="text-[#d4af37]">
                            Оплата: {item.paymentMethod === 'cash' ? 'Наличные' : 'Перевод'} • Сумма: <strong>{Number(item.totalSum || 0).toLocaleString()} ₽</strong>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button onClick={() => handleCopyAddress(item.address, item.phone)} className="glass-pill rounded-lg p-2 text-gray-300 hover:text-white" title="Копировать адрес и телефон">
                            <Copy className="h-4 w-4" />
                          </button>
                          {item.status !== 'approved' && item.status !== 'completed' && (
                            <button
                              onClick={() => handleStatusChange(item.id, 'approved')}
                              className="btn-gold flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px]"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Одобрить</span>
                            </button>
                          )}
                          <button
                            onClick={() => handleStatusChange(item.id, 'completed')}
                            className="rounded-lg border border-emerald-700/60 bg-emerald-950 px-3 py-1.5 text-[11px] text-emerald-200"
                          >
                            Доставлен
                          </button>
                          <button
                            onClick={() => handleStatusChange(item.id, 'rejected')}
                            className="rounded-lg border border-red-700/60 bg-red-950 px-3 py-1.5 text-[11px] text-red-200"
                          >
                            Отказ
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* --- ERROR BOUNDARY --- */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('Ошибка в приложении Flax:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#06150f] p-4 text-[#f5efe0]">
          <div className="glass-card max-w-md rounded-2xl p-6 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-[#e8cb7a]" />
            <h2 className="mt-2 text-lg font-bold text-[#e8cb7a]">Что-то пошло не так</h2>
            <p className="mt-1 text-xs text-gray-300">Пожалуйста, обновите страницу сайта.</p>
            <button onClick={() => window.location.reload()} className="btn-gold mt-4 rounded-full px-6 py-2 text-xs">
              Обновить
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
