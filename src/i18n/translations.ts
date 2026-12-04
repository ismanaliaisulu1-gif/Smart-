import type { Language } from '../types/city.ts';

export const UI_COPY: Record<
  Language,
  {
    brand: string;
    nav: {
      cityMap: string;
      mobility: string;
      ai109: string;
      tourism: string;
      workspace: string;
    };
    actions: {
      signIn: string;
      signOut: string;
      openWorkspace: string;
      orderTaxi: string;
      submit109: string;
      askAi: string;
      exploreMap: string;
    };
    hero: {
      kicker: string;
      headline: string;
      subhead: string;
      residentBtn: string;
      touristBtn: string;
      govBtn: string;
    };
    dataNotice: {
      simulated: string;
      civicRecord: string;
      aiVerified: string;
    };
    roles: {
      resident: string;
      tourist: string;
      government: string;
      residentDesc: string;
      touristDesc: string;
      governmentDesc: string;
    };
    auth: {
      title: string;
      loginTab: string;
      registerTab: string;
      nameLabel: string;
      emailLabel: string;
      passwordLabel: string;
      roleLabel: string;
      departmentLabel: string;
      submitLogin: string;
      submitRegister: string;
      demoTitle: string;
      demoSubtitle: string;
    };
    map: {
      searchPlaceholder: string;
      mode2d: string;
      mode3d: string;
      layersTitle: string;
      pickOnMapHint: string;
    };
    taxi: {
      partnerLabel: string;
      title: string;
      subtitle: string;
      pickupLabel: string;
      destLabel: string;
      launchBtn: string;
      estimatedFare: string;
      sectionLabel: string;
      headline: string;
      description: string;
      ctaBtn: string;
    };
    ai109: {
      title: string;
      subtitle: string;
      descLabel: string;
      addressLabel: string;
      photoLabel: string;
      pickLocationBtn: string;
      analyzeBtn: string;
      submitBtn: string;
      trackTitle: string;
    };
    tourism: {
      title: string;
      subtitle: string;
      interestsTitle: string;
      routeBuilderTitle: string;
      fromLabel: string;
      toLabel: string;
    };
    admin: {
      digitalTwin: string;
      cameraAi: string;
      emergency: string;
      departments: string;
      scenariosTitle: string;
    };
  }
> = {
  kk: {
    brand: 'QYZYLORDA SMART AI',
    nav: {
      cityMap: 'Қала картасы',
      mobility: 'Көлік & Такси',
      ai109: 'AI 109',
      tourism: 'Туризм',
      workspace: 'Кабинет',
    },
    actions: {
      signIn: 'Кіру / Тіркелу',
      signOut: 'Шығу',
      openWorkspace: 'Менің кабинетім',
      orderTaxi: 'Такси шақыру',
      submit109: '109 өтініш беру',
      askAi: 'Smart AI көмекші',
      exploreMap: 'Картаны ашу',
    },
    hero: {
      kicker: 'Қызылорда қаласының бірыңғай цифрлық экожүйесі',
      headline: 'Бір қала, бір карта, бір интеллектуалды цифрлық экожүйе',
      subhead:
        'Тұрғындарды, туристерді, 109 қызметін, ТЖД, көлік басқармасын және Қаланың Цифрлық Егізін нақты геокеңістіктік платформада біріктіреді.',
      residentBtn: 'Тұрғын кабинеті',
      touristBtn: 'Турист порталы',
      govBtn: 'Әкімдік және басқармалар',
    },
    dataNotice: {
      simulated: 'Модельденген демо телеметрия',
      civicRecord: 'Сақталған азаматтық жазба',
      aiVerified: 'Gemini AI талдауы',
    },
    roles: {
      resident: 'Тұрғын режимі',
      tourist: 'Турист режимі',
      government: 'Мемлекеттік басқару',
      residentDesc: '109 өтініштер беру, автобус бағыттары, такси және қалалық ескертулер.',
      touristDesc: 'Қорқыт Ата, Байқоңыр, қонақүйлер, мейрамханалар және AI гид.',
      governmentDesc: 'Цифрлық егіз, бейнеаналитика, Сырдария бақылауы және басқармалар.',
    },
    auth: {
      title: 'QYZYLORDA SMART AI жүйесіне кіру',
      loginTab: 'Кіру',
      registerTab: 'Тіркелу',
      nameLabel: 'Аты-жөні',
      emailLabel: 'Электрондық пошта',
      passwordLabel: 'Құпиясөз',
      roleLabel: 'Пайдаланушы рөлі',
      departmentLabel: 'Басқарма / Департамент',
      submitLogin: 'Жүйеге кіру',
      submitRegister: 'Тіркелуді аяқтау',
      demoTitle: 'Жылдам демо рөлді таңдау',
      demoSubtitle: 'Серверлік сессия арқылы рөлдік кабинетті бірден тексеріңіз',
    },
    map: {
      searchPlaceholder: 'Көше, нысан немесе бағыт нөмірін іздеңіз...',
      mode2d: '2D Карта',
      mode3d: '3D Қала егізі',
      layersTitle: 'Карта қабаттары',
      pickOnMapHint: 'Өтініш орнын таңдау үшін картаны басыңыз',
    },
    taxi: {
      partnerLabel: 'Ресми такси серіктесі · Qajet Taxi',
      title: 'Qajet Taxi қосымшасы арқылы тапсырыс',
      subtitle: 'Әуежай, теміржол вокзалы, қонақүйлер және қала ішіндегі жылдам сапарлар.',
      pickupLabel: 'Алып кету орны',
      destLabel: 'Баратын жер',
      launchBtn: 'Qajet Taxi шақыру',
      estimatedFare: 'Болжамды құны',
      sectionLabel: 'Такси шақыру',
      headline: 'Қала ішінде жүру оңай!',
      description: 'Қызылорда бойынша жылдам әрі сенімді сапар — ресми Qajet Taxi қосымшасында.',
      ctaBtn: 'Qajet Taxi шақыру',
    },
    ai109: {
      title: 'AI 109 — Зияткерлік өтініштерді өңдеу',
      subtitle: 'Мәтін мен фотоны талдап, санатты, басымдықты, қайталануды және жауапты басқарманы автоматты анықтайды.',
      descLabel: 'Мәселені сипаттаңыз',
      addressLabel: 'Мекенжай немесе бағдар',
      photoLabel: 'Фотосурет тіркеу (міндетті емес)',
      pickLocationBtn: 'Картадан орын таңдау',
      analyzeBtn: 'AI арқылы талдау',
      submitBtn: '109 қызметіне жіберу',
      trackTitle: 'Тіркелген 109 өтініштер тізілімі',
    },
    tourism: {
      title: 'Қызылорда өңірінің туристік нұсқаулығы',
      subtitle: 'Байқоңыр, Қорқыт Ата кешені, Сырдария жағалауы және жеке AI саяхат бағыттары.',
      interestsTitle: 'Қызығушылығыңыз бойынша сүзгі',
      routeBuilderTitle: 'Қонақүйден көрікті жерге бағыт есептеу',
      fromLabel: 'Қайдан (Қонақүй / Вокзал / Әуежай)',
      toLabel: 'Қайда (Туристік нысан)',
    },
    admin: {
      digitalTwin: 'Қаланың Цифрлық Егізі',
      cameraAi: 'AI Бейнебақылау',
      emergency: 'ТЖД және Сырдария',
      departments: 'Басқарма кабинеттері',
      scenariosTitle: 'Қала дамуының сценарийлік симуляторы',
    },
  },
  ru: {
    brand: 'QYZYLORDA SMART AI',
    nav: {
      cityMap: 'Карта города',
      mobility: 'Транспорт и Такси',
      ai109: 'AI 109',
      tourism: 'Туризм',
      workspace: 'Кабинет',
    },
    actions: {
      signIn: 'Войти / Регистрация',
      signOut: 'Выйти',
      openWorkspace: 'Мой кабинет',
      orderTaxi: 'Заказать такси',
      submit109: 'Подать заявку 109',
      askAi: 'Smart AI ассистент',
      exploreMap: 'Открыть карту',
    },
    hero: {
      kicker: 'Единая цифровая экосистема города Кызылорда',
      headline: 'Один город, одна карта, одна интеллектуальная цифровая экосистема',
      subhead:
        'Объединяет жителей, туристов, службу 109, ДЧС, управление транспорта и Цифровой Двойник города на единой геопространственной платформе.',
      residentBtn: 'Кабинет жителя',
      touristBtn: 'Портал туриста',
      govBtn: 'Акимат и ведомства',
    },
    dataNotice: {
      simulated: 'Моделируемая демо-телеметрия',
      civicRecord: 'Сохраненная запись 109',
      aiVerified: 'Анализ Gemini AI',
    },
    roles: {
      resident: 'Режим жителя',
      tourist: 'Режим туриста',
      government: 'Госуправление',
      residentDesc: 'Подача заявок в 109, маршруты автобусов, партнерское такси и уведомления.',
      touristDesc: 'Байконур, мемориал Коркыт Ата, отели, рестораны и ИИ-маршруты.',
      governmentDesc: 'Цифровой двойник, видеоаналитика, мониторинг Сырдарьи и ведомства.',
    },
    auth: {
      title: 'Вход в платформу QYZYLORDA SMART AI',
      loginTab: 'Вход',
      registerTab: 'Регистрация',
      nameLabel: 'Имя и фамилия',
      emailLabel: 'Электронная почта',
      passwordLabel: 'Пароль',
      roleLabel: 'Режим пользователя',
      departmentLabel: 'Ведомство / Департамент',
      submitLogin: 'Войти в кабинет',
      submitRegister: 'Завершить регистрацию',
      demoTitle: 'Быстрый демо-вход по ролям',
      demoSubtitle: 'Мгновенная серверная авторизация для проверки каждого кабинета',
    },
    map: {
      searchPlaceholder: 'Поиск улиц, адресов, остановок или объектов...',
      mode2d: '2D Карта',
      mode3d: '3D Город',
      layersTitle: 'Слои карты',
      pickOnMapHint: 'Нажмите на карту, чтобы выбрать координаты заявки',
    },
    taxi: {
      partnerLabel: 'Официальный партнер · Qajet Taxi',
      title: 'Заказ такси через Qajet Taxi',
      subtitle: 'Быстрые поездки из аэропорта, Ж/Д вокзала, отелей и по всему городу.',
      pickupLabel: 'Откуда',
      destLabel: 'Куда',
      launchBtn: 'Вызвать Qajet Taxi',
      estimatedFare: 'Расчетная стоимость',
      sectionLabel: 'Вызов такси',
      headline: 'Передвигаться по городу просто!',
      description: 'Быстрые и удобные поездки по Кызылорде в официальном приложении Qajet Taxi.',
      ctaBtn: 'Вызвать Qajet Taxi',
    },
    ai109: {
      title: 'AI 109 — Интеллектуальный прием обращений',
      subtitle: 'ИИ классифицирует проблему по 9 категориям, находит дубликаты на карте и формирует отчет для ведомства.',
      descLabel: 'Описание проблемы',
      addressLabel: 'Адрес или ориентир',
      photoLabel: 'Загрузить фото (необязательно)',
      pickLocationBtn: 'Выбрать на карте',
      analyzeBtn: 'Анализировать с AI',
      submitBtn: 'Отправить в службу 109',
      trackTitle: 'Реестр обращений службы 109',
    },
    tourism: {
      title: 'Туристический гид по Кызылординской области',
      subtitle: 'Байконур, мемориал Коркыт Ата, набережная Сырдарьи и персональные маршруты с ИИ.',
      interestsTitle: 'Подбор по интересам',
      routeBuilderTitle: 'Маршрут от отеля или вокзала до локации',
      fromLabel: 'Откуда (Отель / Вокзал / Аэропорт)',
      toLabel: 'Куда (Достопримечательность)',
    },
    admin: {
      digitalTwin: 'Цифровой Двойник',
      cameraAi: 'ИИ Видеоаналитика',
      emergency: 'ЧС и Сырдарья',
      departments: 'Дашборды ведомств',
      scenariosTitle: 'Симулятор сценариев развития города',
    },
  },
  en: {
    brand: 'QYZYLORDA SMART AI',
    nav: {
      cityMap: 'City Map',
      mobility: 'Mobility & Taxi',
      ai109: 'AI 109',
      tourism: 'Tourism',
      workspace: 'Workspace',
    },
    actions: {
      signIn: 'Sign In / Register',
      signOut: 'Sign Out',
      openWorkspace: 'Open Workspace',
      orderTaxi: 'Order Taxi',
      submit109: 'Submit 109 Report',
      askAi: 'Smart AI Assistant',
      exploreMap: 'Open City Map',
    },
    hero: {
      kicker: 'Unified Digital City Ecosystem for Kyzylorda, Kazakhstan',
      headline: 'One City, One Map, One Intelligent Digital Ecosystem',
      subhead:
        'Connecting residents, tourists, 109 civic dispatch, emergency services, public transport, and the City Digital Twin on a single geospatial platform.',
      residentBtn: 'Resident Portal',
      touristBtn: 'Tourist Guide',
      govBtn: 'Administration & Agencies',
    },
    dataNotice: {
      simulated: 'Simulated Demo Telemetry',
      civicRecord: 'Persisted Civic Record',
      aiVerified: 'Gemini AI Analysis',
    },
    roles: {
      resident: 'Resident Mode',
      tourist: 'Tourist Mode',
      government: 'Government Mode',
      residentDesc: 'Submit 109 issues on the map, track status, find buses, order partner taxis, and view alerts.',
      touristDesc: 'Explore Baikonur, Korkyt Ata Memorial, hotels, dining, and AI sightseeing routes.',
      governmentDesc: 'Digital Twin, AI camera analytics, Syr Darya flood shield, and 6 agency consoles.',
    },
    auth: {
      title: 'Access QYZYLORDA SMART AI',
      loginTab: 'Sign In',
      registerTab: 'Register',
      nameLabel: 'Full Name',
      emailLabel: 'Email Address',
      passwordLabel: 'Password',
      roleLabel: 'Select User Mode',
      departmentLabel: 'Assigned Department',
      submitLogin: 'Sign In to Workspace',
      submitRegister: 'Create Account & Open Dashboard',
      demoTitle: 'Quick Role Evaluation',
      demoSubtitle: 'Authenticate via server-signed session for any city role or department',
    },
    map: {
      searchPlaceholder: 'Search streets, landmarks, bus routes, or districts...',
      mode2d: '2D Map',
      mode3d: '3D City Twin',
      layersTitle: 'Map Layers',
      pickOnMapHint: 'Click anywhere on the map to pin complaint coordinates',
    },
    taxi: {
      partnerLabel: 'Official Mobility Partner · Qajet Taxi',
      title: 'Order with Qajet Taxi',
      subtitle: 'Fast city rides between the airport, railway station, hotels, and landmarks.',
      pickupLabel: 'Pickup Location',
      destLabel: 'Destination',
      launchBtn: 'Order Qajet Taxi',
      estimatedFare: 'Estimated Fare',
      sectionLabel: 'Order Taxi',
      headline: 'Getting around the city is easy!',
      description: 'Fast, reliable rides across Kyzylorda in the official Qajet Taxi app.',
      ctaBtn: 'Order Qajet Taxi',
    },
    ai109: {
      title: 'AI 109 — Intelligent Civic Dispatch',
      subtitle: 'Automatically classifies into 9 municipal categories, detects nearby duplicate clusters, estimates priority, and generates an agency brief.',
      descLabel: 'Describe the city issue',
      addressLabel: 'Street address or landmark',
      photoLabel: 'Attach photo evidence (optional)',
      pickLocationBtn: 'Pick on Map',
      analyzeBtn: 'Analyze with AI 109',
      submitBtn: 'Submit to 109 Service',
      trackTitle: 'Active 109 Civic Reports',
    },
    tourism: {
      title: 'Kyzylorda Regional Tourism Portal',
      subtitle: 'Curated sightseeing across Baikonur, Korkyt Ata Memorial Complex, Syr Darya riverfront, and multilingual AI trip planning.',
      interestsTitle: 'Filter by Interest',
      routeBuilderTitle: 'Door-to-Attraction Route & Travel Estimator',
      fromLabel: 'Origin (Hotel / Airport / Station)',
      toLabel: 'Attraction Destination',
    },
    admin: {
      digitalTwin: 'City Digital Twin',
      cameraAi: 'AI Camera Monitoring',
      emergency: 'Smart Emergency',
      departments: 'Department Consoles',
      scenariosTitle: 'Urban Development Scenario Simulator',
    },
  },
};
