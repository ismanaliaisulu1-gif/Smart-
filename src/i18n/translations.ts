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
      missingChild: string;
    };
    missingChild: {
      navLabel: string;
      sectionTitle: string;
      sectionSubtitle: string;
      reportBtn: string;
      formTitle: string;
      childName: string;
      age: string;
      gender: string;
      boy: string;
      girl: string;
      heightCm: string;
      clothingColor: string;
      clothingType: string;
      distinguishingMarks: string;
      lastSeenTime: string;
      lastSeenPlace: string;
      pickPointHint: string;
      photoLabel: string;
      photoPrivacyHint: string;
      parentPhone: string;
      phonePrivacyHint: string;
      submitBtn: string;
      submitting: string;
      myCasesTitle: string;
      noMyCases: string;
      residentOnlyHint: string;
      statusPending: string;
      statusSearching: string;
      statusFound: string;
      statusClosed: string;
      statusRejected: string;
      bannerPrefix: string;
      bannerLastSeen: string;
      bannerCall: string;
      iSawBtn: string;
      sightingTitle: string;
      sightingLocationLabel: string;
      sightingDescLabel: string;
      sightingSubmit: string;
      sightingSuccess: string;
      adminTitle: string;
      adminSubtitle: string;
      pendingBadge: string;
      approveBtn: string;
      rejectBtn: string;
      radiusLabel: string;
      sendAlertBtn: string;
      smsDemoSent: string;
      markFoundBtn: string;
      closeCaseBtn: string;
      privacyWipedBadge: string;
      aiCameraTitle: string;
      aiDisclaimer: string;
      aiNoFaceNote: string;
      matchConfirmBtn: string;
      matchDismissBtn: string;
      matchConfirmed: string;
      matchDismissed: string;
      sightingsTitle: string;
      noSightings: string;
      auditLogTitle: string;
      parentPhoneGovLabel: string;
      photoGovLabel: string;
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
      missingChild: 'Бала іздеу',
    },
    missingChild: {
      navLabel: 'Бала іздеу',
      sectionTitle: 'Бала іздеу — Жоғалған бала туралы өтініш',
      sectionSubtitle: 'Өтініш әкімдік пен ТЖД тексергеннен кейін ғана аймақ тұрғындарына хабарланады.',
      reportBtn: 'Жоғалған бала туралы хабарлау',
      formTitle: 'Жоғалған бала туралы өтініш формасы',
      childName: 'Баланың аты-жөні',
      age: 'Жасы',
      gender: 'Жынысы',
      boy: 'Ұл',
      girl: 'Қыз',
      heightCm: 'Бойы (шамамен, см)',
      clothingColor: 'Киімінің түсі',
      clothingType: 'Киім түрі (мыс. куртка, шалбар)',
      distinguishingMarks: 'Ерекше белгілері',
      lastSeenTime: 'Соңғы көрген уақыты',
      lastSeenPlace: 'Соңғы көрген жері (картадан белгілеңіз)',
      pickPointHint: 'Соңғы көрген орынды белгілеу үшін картаны басыңыз',
      photoLabel: 'Фотосурет (міндетті емес)',
      photoPrivacyHint: 'Сурет тек әкімдік пен операторға көрінеді, бала табылған соң жойылады.',
      parentPhone: 'Ата-ананың байланыс телефоны',
      phonePrivacyHint: 'Телефон нөмірі басқа тұрғындарға көрсетілмейді.',
      submitBtn: 'Өтінішті жіберу',
      submitting: 'Жіберілуде...',
      myCasesTitle: 'Менің «Бала іздеу» өтініштерім',
      noMyCases: 'Әзірге жоғалған бала бойынша өтініш берілмеген.',
      residentOnlyHint: 'Өтінішті тек жүйеге кірген тұрғын бере алады.',
      statusPending: 'Тексерілуде',
      statusSearching: 'Іздеуде',
      statusFound: 'Табылды',
      statusClosed: 'Жабылды',
      statusRejected: 'Қабылданбады',
      bannerPrefix: 'Бала жоғалды',
      bannerLastSeen: 'соңғы рет көрген жері',
      bannerCall: 'Көрсеңіз 102 немесе 109-ға хабарласыңыз.',
      iSawBtn: 'Мен көрдім',
      sightingTitle: 'Баланы көргеніңіз туралы хабарлау',
      sightingLocationLabel: 'Көрген орын немесе бағдар',
      sightingDescLabel: 'Қысқаша сипаттама (қай бағытқа кетті, қасында кім болды)',
      sightingSubmit: 'Әкімдікке жіберу',
      sightingSuccess: 'Хабарламаңыз әкімдік пен іздеу штабына жеткізілді. Рақмет!',
      adminTitle: 'Бала іздеу — Әкімдік және ТЖД басқару панелі',
      adminSubtitle: 'Өтініштерді растау, іздеу радиусын белгілеу, аймаққа хабарлама жіберу және AI камера кадрларын тексеру.',
      pendingBadge: 'Жаңа өтініш',
      approveBtn: 'Растау',
      rejectBtn: 'Қабылдамау',
      radiusLabel: 'Іздеу аймағының радиусы',
      sendAlertBtn: 'Хабарлама жіберу',
      smsDemoSent: 'SMS жіберілді',
      markFoundBtn: 'Бала табылды (Істі жабу)',
      closeCaseBtn: 'Істі жабу',
      privacyWipedBadge: 'Жеке деректер мен сурет өшірілді (тек статистика сақталды)',
      aiCameraTitle: 'AI Камера іздеу (белгілер бойынша, бет тану ЖОҚ)',
      aiDisclaimer: 'AI тек ұсыныс береді, шешімді оператор қабылдайды',
      aiNoFaceNote: 'Тек киім түсі, бойы, жас шамасы, орны және уақыты бойынша талданады.',
      matchConfirmBtn: 'Растау',
      matchDismissBtn: 'Ұқсамайды',
      matchConfirmed: 'Оператор растады',
      matchDismissed: 'Ұқсамайды деп белгіленді',
      sightingsTitle: 'Тұрғындардан түскен хабарламалар («Мен көрдім»)',
      noSightings: 'Әзірге тұрғындардан хабарлама түспеген.',
      auditLogTitle: 'Әрекеттер журналы (Аудит)',
      parentPhoneGovLabel: 'Ата-ана телефоны (тек әкімдікке)',
      photoGovLabel: 'Жүктелген фото (тек операторға)',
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
      missingChild: 'Поиск ребёнка',
    },
    missingChild: {
      navLabel: 'Поиск ребёнка',
      sectionTitle: 'Поиск ребёнка — Заявка о пропаже',
      sectionSubtitle: 'Заявка проверяется акиматом и ДЧС, после чего уведомление уходит жителям выбранной зоны.',
      reportBtn: 'Сообщить о пропаже ребёнка',
      formTitle: 'Форма заявки о пропавшем ребёнке',
      childName: 'Имя ребёнка',
      age: 'Возраст',
      gender: 'Пол',
      boy: 'Мальчик',
      girl: 'Девочка',
      heightCm: 'Рост (примерно, см)',
      clothingColor: 'Цвет одежды',
      clothingType: 'Тип одежды (напр. куртка, брюки)',
      distinguishingMarks: 'Особые приметы',
      lastSeenTime: 'Время последнего появления',
      lastSeenPlace: 'Место последнего появления (укажите на карте)',
      pickPointHint: 'Нажмите на карту, чтобы отметить место последнего появления',
      photoLabel: 'Фотография (необязательно)',
      photoPrivacyHint: 'Фото видно только акимату и оператору, после закрытия дела удаляется.',
      parentPhone: 'Телефон родителя',
      phonePrivacyHint: 'Номер телефона скрыт от других жителей.',
      submitBtn: 'Отправить заявку',
      submitting: 'Отправка...',
      myCasesTitle: 'Мои заявки по поиску ребёнка',
      noMyCases: 'Заявок о пропаже ребёнка пока нет.',
      residentOnlyHint: 'Подать заявку может только авторизованный житель.',
      statusPending: 'На проверке',
      statusSearching: 'В поиске',
      statusFound: 'Найден',
      statusClosed: 'Закрыто',
      statusRejected: 'Отклонено',
      bannerPrefix: 'Пропал ребёнок',
      bannerLastSeen: 'последний раз видели',
      bannerCall: 'Если видели — позвоните 102 или 109.',
      iSawBtn: 'Я видел(а)',
      sightingTitle: 'Сообщить, где видели ребёнка',
      sightingLocationLabel: 'Место или ориентир',
      sightingDescLabel: 'Краткое описание (направление движения, подробности)',
      sightingSubmit: 'Отправить в акимат',
      sightingSuccess: 'Ваше сообщение передано в штаб поиска и акимат. Спасибо!',
      adminTitle: 'Поиск ребёнка — Панель управления Акимата и ДЧС',
      adminSubtitle: 'Проверка заявок, настройка радиуса поиска, оповещение зоны и проверка кадров ИИ-камер.',
      pendingBadge: 'Новая заявка',
      approveBtn: 'Подтвердить',
      rejectBtn: 'Отклонить',
      radiusLabel: 'Радиус зоны поиска',
      sendAlertBtn: 'Отправить уведомление',
      smsDemoSent: 'SMS отправлено',
      markFoundBtn: 'Ребёнок найден (Закрыть дело)',
      closeCaseBtn: 'Закрыть дело',
      privacyWipedBadge: 'Фото и персональные данные удалены (оставлена только статистика)',
      aiCameraTitle: 'Поиск по ИИ-камерам (по приметам, БЕЗ распознавания лиц)',
      aiDisclaimer: 'ИИ даёт только рекомендации, решение принимает оператор',
      aiNoFaceNote: 'Анализ идёт только по цвету одежды, росту, возрасту, месту и времени.',
      matchConfirmBtn: 'Подтвердить',
      matchDismissBtn: 'Не подходит',
      matchConfirmed: 'Подтверждено оператором',
      matchDismissed: 'Отклонено оператором',
      sightingsTitle: 'Сообщения жителей («Я видел»)',
      noSightings: 'Сообщений от жителей пока не поступало.',
      auditLogTitle: 'Журнал действий (Аудит)',
      parentPhoneGovLabel: 'Телефон родителя (только для акимата)',
      photoGovLabel: 'Загруженное фото (только для оператора)',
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
      missingChild: 'Missing Child',
    },
    missingChild: {
      navLabel: 'Missing Child',
      sectionTitle: 'Missing Child — Civic Alert & Search',
      sectionSubtitle: 'Reports are verified by the Akimat & Emergency Department before notifying residents in the radius.',
      reportBtn: 'Report Missing Child',
      formTitle: 'Missing Child Report Form',
      childName: 'Child Name',
      age: 'Age',
      gender: 'Gender',
      boy: 'Boy',
      girl: 'Girl',
      heightCm: 'Approx. Height (cm)',
      clothingColor: 'Clothing Color',
      clothingType: 'Clothing Type (e.g. jacket, pants)',
      distinguishingMarks: 'Distinguishing Marks',
      lastSeenTime: 'Last Seen Time',
      lastSeenPlace: 'Last Seen Location (click on map)',
      pickPointHint: 'Click on the map to pin the last seen location',
      photoLabel: 'Photo (optional)',
      photoPrivacyHint: 'Visible only to Akimat & operators; permanently deleted once resolved.',
      parentPhone: 'Parent Contact Phone',
      phonePrivacyHint: 'Phone number is never shown to other residents.',
      submitBtn: 'Submit Report',
      submitting: 'Submitting...',
      myCasesTitle: 'My Missing Child Reports',
      noMyCases: 'You have not submitted any missing child reports.',
      residentOnlyHint: 'Only signed-in residents can submit a missing child report.',
      statusPending: 'Under Review',
      statusSearching: 'Active Search',
      statusFound: 'Found',
      statusClosed: 'Closed',
      statusRejected: 'Rejected',
      bannerPrefix: 'Missing Child Alert',
      bannerLastSeen: 'last seen near',
      bannerCall: 'If seen, please call 102 or 109 immediately.',
      iSawBtn: 'I Saw Them',
      sightingTitle: 'Report a Sighting',
      sightingLocationLabel: 'Location or landmark where seen',
      sightingDescLabel: 'Brief description (direction, details)',
      sightingSubmit: 'Send to Akimat',
      sightingSuccess: 'Your sighting has been forwarded to the Akimat search desk. Thank you!',
      adminTitle: 'Missing Child — Akimat & Emergency Command',
      adminSubtitle: 'Verify reports, draw search radius, notify residents in zone, and review attribute-based AI camera suggestions.',
      pendingBadge: 'New Report',
      approveBtn: 'Approve',
      rejectBtn: 'Reject',
      radiusLabel: 'Search Zone Radius',
      sendAlertBtn: 'Send Zone Alert',
      smsDemoSent: 'SMS sent',
      markFoundBtn: 'Child Found (Close Case)',
      closeCaseBtn: 'Close Case',
      privacyWipedBadge: 'Photo and personal data wiped (anonymized statistics only)',
      aiCameraTitle: 'AI Camera Search (Attribute-based, NO facial recognition)',
      aiDisclaimer: 'AI provides suggestions only; operators make all decisions',
      aiNoFaceNote: 'Matches strictly by clothing color, approx. height, age range, location, and time.',
      matchConfirmBtn: 'Confirm',
      matchDismissBtn: 'Not a Match',
      matchConfirmed: 'Confirmed by operator',
      matchDismissed: 'Dismissed by operator',
      sightingsTitle: 'Resident Sightings ("I Saw Them")',
      noSightings: 'No resident sightings submitted yet.',
      auditLogTitle: 'Action Audit Log',
      parentPhoneGovLabel: 'Parent Phone (Akimat only)',
      photoGovLabel: 'Uploaded Photo (Operator only)',
    },
  },
};
