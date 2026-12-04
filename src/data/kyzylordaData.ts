import type { DepartmentId, Language } from '../types/city.ts';
import { getQajetTaxiUrl } from './qajetTaxi.ts';

export const KYZYLORDA_CENTER: [number, number] = [44.8488, 65.4893];

export interface MapPlace {
  id: string;
  category:
    | 'hospital'
    | 'pharmacy'
    | 'school'
    | 'government'
    | 'attraction'
    | 'hotel'
    | 'restaurant'
    | 'transport_hub'
    | 'utility_water'
    | 'utility_power'
    | 'road_repair'
    | 'traffic_congestion'
    | 'garbage_zone'
    | 'shelter';
  name: Record<Language, string>;
  description: Record<Language, string>;
  district: string;
  address: string;
  lat: number;
  lng: number;
  image?: string;
  distanceFromCenterKm?: number;
  travelMinutesByTaxi?: number;
  tags?: string[];
}

export interface BusStop {
  id: string;
  name: Record<Language, string>;
  lat: number;
  lng: number;
  routes: string[];
}

export interface TransitRoute {
  number: string;
  type: 'bus' | 'minibus';
  name: Record<Language, string>;
  direction: Record<Language, string>;
  headwayMin: number;
  fareKzt: number;
  color: string;
  coordinates: [number, number][];
  stopIds: string[];
  simulatedVehicles: Array<{
    id: string;
    lat: number;
    lng: number;
    occupancy: 'Low' | 'Moderate' | 'High';
    speedKmh: number;
  }>;
}

export interface TaxiPresetLocation {
  id: string;
  kind: 'airport' | 'station' | 'hotel' | 'attraction' | 'square';
  name: Record<Language, string>;
  address: string;
  lat: number;
  lng: number;
}

export interface DistrictMetric {
  id: string;
  name: Record<Language, string>;
  population: number;
  waterM3PerDay: number;
  electricityMw: number;
  trafficIndex: number; // 0..100
  roadConditionScore: number; // 0..100
  airQualityAqi: number;
  activeProjects: number;
}

export const DEPARTMENT_META: Record<
  DepartmentId,
  {
    name: Record<Language, string>;
    shortName: Record<Language, string>;
    scope: Record<Language, string>;
  }
> = {
  administration: {
    name: {
      kk: 'Қала әкімдігі',
      ru: 'Городской Акимат',
      en: 'City Administration',
    },
    shortName: { kk: 'Әкімдік', ru: 'Акимат', en: 'Administration' },
    scope: {
      kk: 'Цифрлық егіз, бюджеттік басымдықтар және қалалық аналитика',
      ru: 'Цифровой двойник, развитие города и сводная аналитика',
      en: 'Digital Twin, executive city KPIs, and development scenario planning',
    },
  },
  service_109: {
    name: {
      kk: '109 Бірыңғай байланыс орталығы',
      ru: 'Единый контакт-центр 109',
      en: '109 Public Service Center',
    },
    shortName: { kk: '109 Қызметі', ru: 'Служба 109', en: '109 Service' },
    scope: {
      kk: 'Азаматтардың өтініштерін AI сұрыптау, кластерлеу және бағыттау',
      ru: 'ИИ-сортировка обращений, выявление дубликатов и контроль статусов',
      en: 'AI complaint triage, duplicate clustering, and cross-agency dispatch',
    },
  },
  emergency: {
    name: {
      kk: 'Төтенше жағдайлар департаменті',
      ru: 'Департамент по ЧС',
      en: 'Emergency Department',
    },
    shortName: { kk: 'ТЖД', ru: 'ДЧС', en: 'Emergency' },
    scope: {
      kk: 'Сырдария су деңгейі, су тасқыны шектері және эвакуация',
      ru: 'Уровень Сырдарьи, пороги оповещения и эвакуационные маршруты',
      en: 'Syr Darya flood monitoring, alert thresholds, and shelter readiness',
    },
  },
  transport: {
    name: {
      kk: 'Көлік және жол қозғалысы басқармасы',
      ru: 'Управление транспорта',
      en: 'Transport Department',
    },
    shortName: { kk: 'Көлік', ru: 'Транспорт', en: 'Transport' },
    scope: {
      kk: 'Қоғамдық көлік бағыттары, кептеліс және қиылыс камералары',
      ru: 'Маршруты автобусов, мониторинг заторов и дорожные камеры',
      en: 'Bus fleet headways, congestion corridors, and traffic camera AI',
    },
  },
  housing_municipal: {
    name: {
      kk: 'Тұрғын үй-коммуналдық шаруашылық',
      ru: 'ЖКХ и коммунальные службы',
      en: 'Housing & Municipal Services',
    },
    shortName: { kk: 'ТКШ', ru: 'ЖКХ', en: 'Housing & Municipal' },
    scope: {
      kk: 'Сумен жабдықтау, жылу желілері және қалдықтарды шығару',
      ru: 'Водоснабжение, теплосети и вывоз твердых бытовых отходов',
      en: 'Water mains, municipal waste collection, and neighborhood utilities',
    },
  },
  infrastructure: {
    name: {
      kk: 'Инфрақұрылым және энергетика басқармасы',
      ru: 'Управление инфраструктуры',
      en: 'Infrastructure Department',
    },
    shortName: { kk: 'Инфрақұрылым', ru: 'Инфраструктура', en: 'Infrastructure' },
    scope: {
      kk: 'Жол жөндеу, көше жарықтандыру және электр желілерінің жүктемесі',
      ru: 'Ремонт дорог, уличное освещение и нагрузка на электросети',
      en: 'Road rehabilitation, street lighting feeders, and power grid load',
    },
  },
};

export const MAP_PLACES: MapPlace[] = [
  {
    id: 'place-akimat',
    category: 'government',
    name: {
      kk: 'Қызылорда облысы мен қаласының әкімдігі',
      ru: 'Акимат города Кызылорда',
      en: 'Kyzylorda City Akimat',
    },
    description: {
      kk: 'Орталық алаңдағы негізгі әкімшілік орталық',
      ru: 'Главный административный комплекс на Центральной площади',
      en: 'Primary municipal administration complex on Central Square',
    },
    district: 'Central District',
    address: 'Sultan Beibarys St 1',
    lat: 44.8479,
    lng: 65.4902,
    distanceFromCenterKm: 0.2,
    travelMinutesByTaxi: 2,
  },
  {
    id: 'place-aiteke-bi',
    category: 'attraction',
    name: {
      kk: 'Орталық алаң және Әйтеке би ескерткіші',
      ru: 'Центральная площадь им. Айтеке би',
      en: 'Aiteke Bi Central Square',
    },
    description: {
      kk: 'Қалалық мерекелер, субұрқақтар және тарихи серуен аймағы',
      ru: 'Главная площадь города с фонтанами и пешеходными аллеями',
      en: 'Civic plaza with illuminated fountains and evening promenades',
    },
    district: 'Central District',
    address: 'Aiteke Bi St 12',
    lat: 44.8472,
    lng: 65.4926,
    image: '/src/assets/images/hero_kyzylorda_city_1796385171248.jpg',
    distanceFromCenterKm: 0.3,
    travelMinutesByTaxi: 3,
    tags: ['heritage', 'city_life'],
  },
  {
    id: 'place-syrdarya-embankment',
    category: 'attraction',
    name: {
      kk: 'Сырдария жағалауы және жаңа саябақ',
      ru: 'Набережная реки Сырдарья',
      en: 'Syr Darya River Embankment',
    },
    description: {
      kk: 'Өзен бойындағы 4 шақырымдық жаяу жүргіншілер және веложол аймағы',
      ru: 'Благоустроенная прогулочная набережная вдоль русла Сырдарьи',
      en: 'Landscaped 4 km riverside promenade connecting right and left banks',
    },
    district: 'Riverfront',
    address: 'Syr Darya Embankment',
    lat: 44.8364,
    lng: 65.4812,
    image: '/src/assets/images/syrdarya_riverfront_1796385171926.jpg',
    distanceFromCenterKm: 1.4,
    travelMinutesByTaxi: 6,
    tags: ['nature', 'family'],
  },
  {
    id: 'place-regional-museum',
    category: 'attraction',
    name: {
      kk: 'Қызылорда облыстық тарихи-өлкетану мұражайы',
      ru: 'Кызылординский областной историко-краеведческий музей',
      en: 'Kyzylorda Regional History Museum',
    },
    description: {
      kk: 'Сыр өңірінің ежелгі Жібек жолы қалалары мен этнографиясының көрмесі',
      ru: 'Экспозиции по древним городам Сырдарьи, Сыганаку и культуре края',
      en: 'Exhibitions on ancient Silk Road settlements, ethnography, and Aral heritage',
    },
    district: 'Central District',
    address: 'Aiteke Bi St 41',
    lat: 44.8491,
    lng: 65.4945,
    distanceFromCenterKm: 0.5,
    travelMinutesByTaxi: 4,
    tags: ['heritage', 'museum'],
  },
  {
    id: 'place-korkyt-ata',
    category: 'attraction',
    name: {
      kk: 'Қорқыт Ата мемориалдық кешені (бағыт орталығы)',
      ru: 'Мемориальный комплекс Коркыт Ата (тур-маршрут)',
      en: 'Korkyt Ata Memorial Complex (Excursion Gate)',
    },
    description: {
      kk: 'Қармақшы ауданындағы аңызға айналған қобыз мұнарасы (қаладан 185 км)',
      ru: 'Знаменитый архитектурный памятник в 185 км к северо-западу от Кызылорды',
      en: 'Iconic kobyz-shaped desert monument 185 km NW along the Western Highway',
    },
    district: 'Regional Excursion Hub',
    address: 'Western Highway Tourist Gate, Kyzylorda',
    lat: 44.8655,
    lng: 65.4485,
    image: '/src/assets/images/korkyt_ata_memorial_1796385171475.jpg',
    distanceFromCenterKm: 185,
    travelMinutesByTaxi: 135,
    tags: ['heritage', 'regional'],
  },
  {
    id: 'place-baikonur',
    category: 'attraction',
    name: {
      kk: 'Байқоңыр ғарыш айлағына туристік бағыт',
      ru: 'Туристический маршрут на космодром Байконур',
      en: 'Baikonur Cosmodrome Tour Departure Hub',
    },
    description: {
      kk: 'Ғарыш мұражайы мен ұшыру алаңдарына ресми рұқсатнама арқылы сапар (250 км)',
      ru: 'Официальный выезд к музею космонавтики и стартовым площадкам (250 км)',
      en: 'Accredited regional departure hub for Baikonur Space Museum & Launchpad tours (250 km)',
    },
    district: 'Regional Excursion Hub',
    address: 'Korkyt Ata Highway Terminal',
    lat: 44.8712,
    lng: 65.4562,
    image: '/src/assets/images/baikonur_launch_pad_1796385172422.jpg',
    distanceFromCenterKm: 250,
    travelMinutesByTaxi: 185,
    tags: ['space', 'regional'],
  },
  {
    id: 'place-airport',
    category: 'transport_hub',
    name: {
      kk: 'Қорқыт Ата халықаралық әуежайы (KZO)',
      ru: 'Международный аэропорт Коркыт Ата (KZO)',
      en: 'Korkyt Ata International Airport (KZO)',
    },
    description: {
      kk: '№18 экспресс автобус және серіктес такси аймағы',
      ru: 'Конечная экспресс-автобуса №18 и зона официального такси',
      en: 'Terminus for Airport Express #18 and partner taxi pickup bay',
    },
    district: 'Airport Corridor',
    address: 'Airport Highway 1',
    lat: 44.7165,
    lng: 65.5882,
    distanceFromCenterKm: 16.5,
    travelMinutesByTaxi: 22,
  },
  {
    id: 'place-railway',
    category: 'transport_hub',
    name: {
      kk: 'Қызылорда теміржол вокзалы',
      ru: 'Железнодорожный вокзал Кызылорда',
      en: 'Kyzylorda Railway Station',
    },
    description: {
      kk: '№1, №11 және №24 автобустар тоғысатын ірі көлік торабы',
      ru: 'Ключевой транспортный узел маршрутов №1, №11 и №24',
      en: 'Main rail terminal served by bus routes #1, #11, and #24',
    },
    district: 'Station District',
    address: 'Baiseitova St 1',
    lat: 44.8635,
    lng: 65.5129,
    distanceFromCenterKm: 2.6,
    travelMinutesByTaxi: 9,
  },
  {
    id: 'place-hospital',
    category: 'hospital',
    name: {
      kk: 'Облыстық көпсалалы аурухана',
      ru: 'Областная многопрофильная больница',
      en: 'Kyzylorda Regional Hospital',
    },
    description: {
      kk: 'Тәулік бойы шұғыл медициналық көмек және жедел жәрдем бөлімі',
      ru: 'Круглосуточный стационар и экстренная медицинская помощь',
      en: '24/7 regional trauma, emergency care, and inpatient hospital',
    },
    district: 'Shugyla',
    address: 'Abay Ave 56',
    lat: 44.8398,
    lng: 65.5194,
    distanceFromCenterKm: 2.8,
    travelMinutesByTaxi: 9,
  },
  {
    id: 'place-pharmacy',
    category: 'pharmacy',
    name: {
      kk: 'Орталық тәуліктік дәріхана №1',
      ru: 'Центральная круглосуточная аптека №1',
      en: 'Central 24h Pharmacy #1',
    },
    description: {
      kk: 'Тәулік бойы жұмыс істейтін дәріхана және кезекші фармацевт',
      ru: 'Круглосуточный отпуск медикаментов в центре города',
      en: '24-hour prescription and over-the-counter pharmacy',
    },
    district: 'Central District',
    address: 'Zhibek Zholy St 28',
    lat: 44.8458,
    lng: 65.4938,
    distanceFromCenterKm: 0.4,
    travelMinutesByTaxi: 3,
  },
  {
    id: 'place-university',
    category: 'school',
    name: {
      kk: 'Қорқыт Ата атындағы Қызылорда университеті',
      ru: 'Кызылординский университет им. Коркыт Ата',
      en: 'Korkyt Ata Kyzylorda University',
    },
    description: {
      kk: 'Негізгі академиялық кампус және ғылыми-инновациялық орталық',
      ru: 'Главный академический кампус и технопарк города',
      en: 'Flagship regional university campus and technology hub',
    },
    district: 'Central District',
    address: 'Aiteke Bi St 29A',
    lat: 44.8511,
    lng: 65.4852,
    distanceFromCenterKm: 0.6,
    travelMinutesByTaxi: 4,
  },
  {
    id: 'place-hotel-nomad',
    category: 'hotel',
    name: {
      kk: 'Nomad Palace Hotel',
      ru: 'Отель Nomad Palace',
      en: 'Nomad Palace Hotel',
    },
    description: {
      kk: 'Орталыққа жақын заманауи бизнес-қонақүй, әуежай трансфері бар',
      ru: 'Современный отель рядом с центром с трансфером из аэропорта',
      en: 'Contemporary 4-star business hotel with direct airport transfer access',
    },
    district: 'Central District',
    address: 'Tokmagambetov St 19',
    lat: 44.8445,
    lng: 65.4871,
    distanceFromCenterKm: 0.6,
    travelMinutesByTaxi: 4,
    tags: ['hotel'],
  },
  {
    id: 'place-hotel-sultan',
    category: 'hotel',
    name: {
      kk: 'Sultan Plaza Kyzylorda',
      ru: 'Отель Sultan Plaza',
      en: 'Sultan Plaza Kyzylorda',
    },
    description: {
      kk: 'Сол жағалау мен орталық көпір маңындағы қонақүй',
      ru: 'Гостиничный комплекс у моста на Левый берег',
      en: 'Riverside hotel near the Left Bank bridge and central avenues',
    },
    district: 'Riverfront',
    address: 'Nazarbayev Ave 8',
    lat: 44.8389,
    lng: 65.4834,
    distanceFromCenterKm: 1.2,
    travelMinutesByTaxi: 5,
    tags: ['hotel'],
  },
  {
    id: 'place-restaurant-syr',
    category: 'restaurant',
    name: {
      kk: 'Сыр Самалы этно-мейрамханасы',
      ru: 'Этно-ресторан Сыр Самалы',
      en: 'Syr Samaly Ethno-Restaurant',
    },
    description: {
      kk: 'Сыр өңірінің дәстүрлі тағамдары, бауырсақ және Сырдария балығы',
      ru: 'Традиционная казахская кухня и блюда из сырдарьинской рыбы',
      en: 'Authentic Kyzylorda cuisine, traditional beshbarmak, and local river dishes',
    },
    district: 'Riverfront',
    address: 'Embankment Plaza 4',
    lat: 44.8378,
    lng: 65.4848,
    distanceFromCenterKm: 1.2,
    travelMinutesByTaxi: 5,
    tags: ['cuisine'],
  },
  {
    id: 'place-mall-arai',
    category: 'restaurant',
    name: {
      kk: 'Arai City Mall және отбасылық ойын-сауық орталығы',
      ru: 'ТРЦ Arai City Mall',
      en: 'Arai City Mall & Dining Plaza',
    },
    description: {
      kk: 'Дүкендер, кофеханалар, кинотеатр және демалыс аймағы',
      ru: 'Торгово-развлекательный центр, кафе и кинотеатр',
      en: 'Shopping gallery, cafes, cinema, and indoor family dining',
    },
    district: 'Left Bank (Sol Zhagalau)',
    address: 'Tauelsizdik Ave 24',
    lat: 44.8271,
    lng: 65.4694,
    distanceFromCenterKm: 2.8,
    travelMinutesByTaxi: 9,
    tags: ['entertainment', 'cuisine'],
  },
  {
    id: 'place-road-repair-1',
    category: 'road_repair',
    name: {
      kk: 'Жол жөндеу: Әйтеке би — Желтоқсан',
      ru: 'Ремонт дороги: Айтеке би — Желтоксан',
      en: 'Road Repair Zone: Aiteke Bi & Zheltoksan',
    },
    description: {
      kk: 'Асфальт жабындысын жаңарту (1 жолақ ішінара шектелген)',
      ru: 'Текущий ремонт асфальтового покрытия (частичное сужение 1 полосы)',
      en: 'Asphalt resurfacing active (eastbound lane partial restriction)',
    },
    district: 'Central District',
    address: 'Aiteke Bi St 48',
    lat: 44.8481,
    lng: 65.4892,
  },
  {
    id: 'place-traffic-1',
    category: 'traffic_congestion',
    name: {
      kk: 'Кептеліс аймағы: Жібек жолы қиылысы',
      ru: 'Плотное движение: перекресток Жибек Жолы',
      en: 'Traffic Congestion: Zhibek Zholy Junction',
    },
    description: {
      kk: 'Қарбалас уақыттағы орташа жылдамдық 14 км/сағ',
      ru: 'Затруднение движения в сторону центра, средняя скорость 14 км/ч',
      en: 'Peak-hour queue buildup; average speed 14 km/h (Simulated Demo Telemetry)',
    },
    district: 'Central District',
    address: 'Zhibek Zholy & Korkyt Ata',
    lat: 44.8442,
    lng: 65.4976,
  },
  {
    id: 'place-water-station',
    category: 'utility_water',
    name: {
      kk: 'Қызылорда Су Арнасы бас сорғы станциясы',
      ru: 'Главная насосная станция «Кызылорда Су Арнасы»',
      en: 'Syr Su Arnasy Main Water Pumping Station',
    },
    description: {
      kk: 'Қысым: 4.2 бар · Тәуліктік өткізу 54,200 м³ (Демо телеметрия)',
      ru: 'Давление: 4.2 бар · Расход: 54 200 м³/сут (Демо телеметрия)',
      en: 'Line pressure 4.2 bar · Throughput 54,200 m³/day (Simulated Demo Telemetry)',
    },
    district: 'Tasboget',
    address: 'Waterworks Corridor 3',
    lat: 44.809,
    lng: 65.518,
  },
  {
    id: 'place-power-substation',
    category: 'utility_power',
    name: {
      kk: '«Батыс-110» электр қосалқы станциясы',
      ru: 'Электроподстанция «Батыс-110 кВ»',
      en: 'Batys-110 kV Power Substation',
    },
    description: {
      kk: 'Жүктеме: 68% · Сол жағалау мен орталықты қоректендіру',
      ru: 'Нагрузка: 68% · Электроснабжение Левого берега и центра',
      en: 'Grid load 68% · Feeds Left Bank and Central feeders (Simulated Demo Telemetry)',
    },
    district: 'Left Bank (Sol Zhagalau)',
    address: 'Energy Sector 2',
    lat: 44.8245,
    lng: 65.4622,
  },
  {
    id: 'place-garbage-1',
    category: 'garbage_zone',
    name: {
      kk: 'Қалдық жинау нүктесі: Ақмешіт 19',
      ru: 'Точка вывоза ТБО: мкр. Акмешит 19',
      en: 'Waste Collection Hot-spot: Akmeshit 19',
    },
    description: {
      kk: 'Кезектен тыс тазалау өтініші тіркелген',
      ru: 'Зафиксирована заявка 109 на внеплановый вывоз контейнеров',
      en: 'Active 109 pickup dispatch scheduled for courtyard containers',
    },
    district: 'Akmeshit',
    address: 'Akmeshit Microdistrict 19',
    lat: 44.8594,
    lng: 65.5021,
  },
  {
    id: 'place-shelter-eurasia',
    category: 'shelter',
    name: {
      kk: 'Эвакуациялық пана: «Евразия» спорт кешені',
      ru: 'Пункт эвакуации: СК «Евразия»',
      en: 'Safe Shelter #1: Eurasia Sports Complex',
    },
    description: {
      kk: 'Сыйымдылығы: 850 адам · Медициналық бекет және автономды генератор',
      ru: 'Вместимость: 850 человек · Медпункт и резервное питание',
      en: 'Capacity 850 residents · Backup power, potable water, and medical post',
    },
    district: 'Central North',
    address: 'Abay Ave 64',
    lat: 44.8562,
    lng: 65.4895,
  },
  {
    id: 'place-shelter-leftbank',
    category: 'shelter',
    name: {
      kk: 'Эвакуациялық пана: Сол жағалау мәдениет орталығы',
      ru: 'Пункт эвакуации: Центр Левого берега',
      en: 'Safe Shelter #2: Left Bank Civic Hall',
    },
    description: {
      kk: 'Сыйымдылығы: 600 адам · Өзеннен биік қауіпсіз аймақ',
      ru: 'Вместимость: 600 человек · Безопасная возвышенная площадка',
      en: 'Capacity 600 residents · Elevated flood-safe structural perimeter',
    },
    district: 'Left Bank (Sol Zhagalau)',
    address: 'Tauelsizdik Ave 10',
    lat: 44.823,
    lng: 65.473,
  },
];

export const BUS_STOPS: BusStop[] = [
  {
    id: 'stop-central',
    name: { kk: 'Орталық алаң', ru: 'Центральная площадь', en: 'Central Square' },
    lat: 44.8477,
    lng: 65.4914,
    routes: ['1', '7', '11', '18'],
  },
  {
    id: 'stop-university',
    name: { kk: 'Қорқыт Ата ун-ті', ru: 'Университет Коркыт Ата', en: 'Korkyt Ata University' },
    lat: 44.8515,
    lng: 65.4848,
    routes: ['1', '24'],
  },
  {
    id: 'stop-zhibek',
    name: { kk: 'Жібек жолы базары', ru: 'Рынок Жибек Жолы', en: 'Zhibek Zholy Market' },
    lat: 44.8442,
    lng: 65.4976,
    routes: ['1', '7', '18'],
  },
  {
    id: 'stop-station',
    name: { kk: 'Т/Ж Вокзалы', ru: 'Ж/Д Вокзал', en: 'Railway Station' },
    lat: 44.8628,
    lng: 65.5119,
    routes: ['1', '11', '24'],
  },
  {
    id: 'stop-akmeshit',
    name: { kk: 'Ақмешіт шағын ауданы', ru: 'Мкр. Акмешит', en: 'Akmeshit Microdistrict' },
    lat: 44.8588,
    lng: 65.5015,
    routes: ['11', '24'],
  },
  {
    id: 'stop-embankment',
    name: { kk: 'Сырдария көпірі', ru: 'Мост Сырдарья', en: 'Syr Darya Bridge' },
    lat: 44.8358,
    lng: 65.4792,
    routes: ['7', '11'],
  },
  {
    id: 'stop-leftbank',
    name: { kk: 'Сол жағалау (Arai)', ru: 'Левый берег (Arai)', en: 'Left Bank (Arai Mall)' },
    lat: 44.8273,
    lng: 65.4699,
    routes: ['11'],
  },
  {
    id: 'stop-tasboget',
    name: { kk: 'Тасбөгет орталығы', ru: 'Центр Тасбогет', en: 'Tasboget Center' },
    lat: 44.786,
    lng: 65.537,
    routes: ['7', '18'],
  },
  {
    id: 'stop-airport',
    name: { kk: 'Әуежай KZO', ru: 'Аэропорт KZO', en: 'KZO Airport Terminal' },
    lat: 44.718,
    lng: 65.586,
    routes: ['18'],
  },
];

export const TRANSIT_ROUTES: TransitRoute[] = [
  {
    number: '1',
    type: 'bus',
    name: {
      kk: '№1 Орталық сақиналы бағыт',
      ru: '№1 Центральный кольцевой',
      en: '#1 Central City Loop',
    },
    direction: {
      kk: 'Вокзал → Әйтеке би → Университет → Жібек жолы → Вокзал',
      ru: 'Вокзал → Айтеке би → Университет → Жибек Жолы → Вокзал',
      en: 'Railway Station → Aiteke Bi → University → Zhibek Zholy → Station',
    },
    headwayMin: 8,
    fareKzt: 90,
    color: '#0891b2',
    coordinates: [
      [44.8628, 65.5119],
      [44.855, 65.498],
      [44.8515, 65.4848],
      [44.8477, 65.4914],
      [44.8442, 65.4976],
      [44.853, 65.507],
      [44.8628, 65.5119],
    ],
    stopIds: ['stop-station', 'stop-university', 'stop-central', 'stop-zhibek'],
    simulatedVehicles: [
      { id: 'BUS-104', lat: 44.8515, lng: 65.486, occupancy: 'Moderate', speedKmh: 28 },
      { id: 'BUS-109', lat: 44.854, lng: 65.505, occupancy: 'Low', speedKmh: 34 },
    ],
  },
  {
    number: '7',
    type: 'minibus',
    name: {
      kk: '№7 Тасбөгет — Орталық',
      ru: '№7 Тасбогет — Центр',
      en: '#7 Tasboget — City Center',
    },
    direction: {
      kk: 'Тасбөгет → Сырдария көпірі → Орталық алаң → Жібек жолы',
      ru: 'Тасбогет → Мост Сырдарья → Центральная площадь → Жибек Жолы',
      en: 'Tasboget → Syr Darya Bridge → Central Square → Zhibek Zholy',
    },
    headwayMin: 6,
    fareKzt: 90,
    color: '#0284c7',
    coordinates: [
      [44.786, 65.537],
      [44.812, 65.512],
      [44.8358, 65.4792],
      [44.8477, 65.4914],
      [44.8442, 65.4976],
    ],
    stopIds: ['stop-tasboget', 'stop-embankment', 'stop-central', 'stop-zhibek'],
    simulatedVehicles: [
      { id: 'MB-702', lat: 44.822, lng: 65.495, occupancy: 'High', speedKmh: 31 },
    ],
  },
  {
    number: '11',
    type: 'bus',
    name: {
      kk: '№11 Т/Ж Вокзалы — Сол жағалау',
      ru: '№11 Ж/Д Вокзал — Левый берег',
      en: '#11 Railway Station — Left Bank',
    },
    direction: {
      kk: 'Вокзал → Ақмешіт → Орталық алаң → Сырдария көпірі → Сол жағалау',
      ru: 'Вокзал → Акмешит → Центральная площадь → Мост → Левый берег',
      en: 'Railway Station → Akmeshit → Central Square → Bridge → Left Bank',
    },
    headwayMin: 10,
    fareKzt: 90,
    color: '#0d9488',
    coordinates: [
      [44.8628, 65.5119],
      [44.8588, 65.5015],
      [44.8477, 65.4914],
      [44.8358, 65.4792],
      [44.8273, 65.4699],
    ],
    stopIds: ['stop-station', 'stop-akmeshit', 'stop-central', 'stop-embankment', 'stop-leftbank'],
    simulatedVehicles: [
      { id: 'BUS-118', lat: 44.841, lng: 65.485, occupancy: 'Moderate', speedKmh: 25 },
    ],
  },
  {
    number: '18',
    type: 'bus',
    name: {
      kk: '№18 Әуежай Экспресс',
      ru: '№18 Аэропорт Экспресс',
      en: '#18 Airport Express',
    },
    direction: {
      kk: 'Әуежай KZO → Тасбөгет → Жібек жолы → Орталық алаң',
      ru: 'Аэропорт KZO → Тасбогет → Жибек Жолы → Центральная площадь',
      en: 'KZO Airport → Tasboget → Zhibek Zholy → Central Square',
    },
    headwayMin: 20,
    fareKzt: 150,
    color: '#2563eb',
    coordinates: [
      [44.718, 65.586],
      [44.786, 65.537],
      [44.8442, 65.4976],
      [44.8477, 65.4914],
    ],
    stopIds: ['stop-airport', 'stop-tasboget', 'stop-zhibek', 'stop-central'],
    simulatedVehicles: [
      { id: 'EXP-181', lat: 44.758, lng: 65.559, occupancy: 'Low', speedKmh: 48 },
    ],
  },
  {
    number: '24',
    type: 'minibus',
    name: {
      kk: '№24 Ақмешіт — Университет',
      ru: '№24 Акмешит — Университет',
      en: '#24 Akmeshit — University',
    },
    direction: {
      kk: 'Вокзал → Ақмешіт → Қорқыт Ата университеті',
      ru: 'Вокзал → Акмешит → Университет Коркыт Ата',
      en: 'Railway Station → Akmeshit → Korkyt Ata University',
    },
    headwayMin: 9,
    fareKzt: 90,
    color: '#0f766e',
    coordinates: [
      [44.8628, 65.5119],
      [44.8588, 65.5015],
      [44.8515, 65.4848],
    ],
    stopIds: ['stop-station', 'stop-akmeshit', 'stop-university'],
    simulatedVehicles: [
      { id: 'MB-245', lat: 44.855, lng: 65.493, occupancy: 'Moderate', speedKmh: 29 },
    ],
  },
];

export const TAXI_PRESET_LOCATIONS: TaxiPresetLocation[] = [
  {
    id: 'taxi-airport',
    kind: 'airport',
    name: { kk: 'Қорқыт Ата әуежайы (KZO)', ru: 'Аэропорт Коркыт Ата (KZO)', en: 'Korkyt Ata Airport (KZO)' },
    address: 'Airport Highway 1',
    lat: 44.7165,
    lng: 65.5882,
  },
  {
    id: 'taxi-station',
    kind: 'station',
    name: { kk: 'Қызылорда Т/Ж Вокзалы', ru: 'Ж/Д Вокзал Кызылорда', en: 'Kyzylorda Railway Station' },
    address: 'Baiseitova St 1',
    lat: 44.8635,
    lng: 65.5129,
  },
  {
    id: 'taxi-nomad',
    kind: 'hotel',
    name: { kk: 'Nomad Palace қонақүйі', ru: 'Отель Nomad Palace', en: 'Nomad Palace Hotel' },
    address: 'Tokmagambetov St 19',
    lat: 44.8445,
    lng: 65.4871,
  },
  {
    id: 'taxi-sultan',
    kind: 'hotel',
    name: { kk: 'Sultan Plaza қонақүйі', ru: 'Отель Sultan Plaza', en: 'Sultan Plaza Kyzylorda' },
    address: 'Nazarbayev Ave 8',
    lat: 44.8389,
    lng: 65.4834,
  },
  {
    id: 'taxi-square',
    kind: 'square',
    name: { kk: 'Әйтеке би Орталық алаңы', ru: 'Центральная площадь Айтеке би', en: 'Aiteke Bi Central Square' },
    address: 'Aiteke Bi St 12',
    lat: 44.8472,
    lng: 65.4926,
  },
  {
    id: 'taxi-embankment',
    kind: 'attraction',
    name: { kk: 'Сырдария жағалауы', ru: 'Набережная Сырдарьи', en: 'Syr Darya Embankment' },
    address: 'Syr Darya Embankment',
    lat: 44.8364,
    lng: 65.4812,
  },
  {
    id: 'taxi-korkyt-gate',
    kind: 'attraction',
    name: { kk: 'Қорқыт Ата мемориалы бағыты', ru: 'Мемориал Коркыт Ата (выезд)', en: 'Korkyt Ata Memorial Gate' },
    address: 'Western Highway Gate',
    lat: 44.8655,
    lng: 65.4485,
  },
];

export const DISTRICT_METRICS: DistrictMetric[] = [
  {
    id: 'central',
    name: { kk: 'Орталық аудан', ru: 'Центральный район', en: 'Central District' },
    population: 118400,
    waterM3PerDay: 19400,
    electricityMw: 46.2,
    trafficIndex: 74,
    roadConditionScore: 78,
    airQualityAqi: 42,
    activeProjects: 6,
  },
  {
    id: 'left-bank',
    name: { kk: 'Сол жағалау (Sol Zhagalau)', ru: 'Левый берег (Сол жағалау)', en: 'Left Bank (Sol Zhagalau)' },
    population: 48200,
    waterM3PerDay: 9800,
    electricityMw: 24.5,
    trafficIndex: 38,
    roadConditionScore: 91,
    airQualityAqi: 29,
    activeProjects: 9,
  },
  {
    id: 'tasboget',
    name: { kk: 'Тасбөгет', ru: 'Тасбогет', en: 'Tasboget' },
    population: 34900,
    waterM3PerDay: 11200,
    electricityMw: 19.8,
    trafficIndex: 52,
    roadConditionScore: 64,
    airQualityAqi: 38,
    activeProjects: 4,
  },
  {
    id: 'akmeshit',
    name: { kk: 'Ақмешіт', ru: 'Акмешит', en: 'Akmeshit' },
    population: 62100,
    waterM3PerDay: 13800,
    electricityMw: 28.4,
    trafficIndex: 63,
    roadConditionScore: 73,
    airQualityAqi: 44,
    activeProjects: 5,
  },
];

export const FLOOD_RISK_ZONES = [
  {
    id: 'flood-zone-north',
    name: {
      kk: 'Сырдария жағалауы — Солтүстік сектор',
      ru: 'Пойма Сырдарьи — Северный сектор',
      en: 'Syr Darya Embankment — North Sector',
    },
    risk: 'moderate',
    coordinates: [
      [44.841, 65.472],
      [44.838, 65.479],
      [44.832, 65.483],
      [44.830, 65.475],
    ] as [number, number][],
  },
  {
    id: 'flood-zone-tasboget',
    name: {
      kk: 'Тасбөгет төменгі арна аймағы',
      ru: 'Низменная зона Тасбогет',
      en: 'Tasboget Lowland Riverbank Zone',
    },
    risk: 'high',
    coordinates: [
      [44.798, 65.512],
      [44.792, 65.523],
      [44.783, 65.528],
      [44.787, 65.515],
    ] as [number, number][],
  },
];

export const EVACUATION_CORRIDORS = [
  {
    id: 'evac-1',
    name: {
      kk: 'Эвакуация бағыты №1 → СК «Евразия»',
      ru: 'Маршрут эвакуации №1 → СК «Евразия»',
      en: 'Evacuation Corridor #1 → Eurasia Sports Complex',
    },
    coordinates: [
      [44.8358, 65.4792],
      [44.8477, 65.4914],
      [44.8562, 65.4895],
    ] as [number, number][],
  },
  {
    id: 'evac-2',
    name: {
      kk: 'Эвакуация бағыты №2 → Сол жағалау залы',
      ru: 'Маршрут эвакуации №2 → Центр Левого берега',
      en: 'Evacuation Corridor #2 → Left Bank Civic Hall',
    },
    coordinates: [
      [44.833, 65.477],
      [44.827, 65.474],
      [44.823, 65.473],
    ] as [number, number][],
  },
];

export const SYR_DARYA_HYDRO_SERIES = [
  { day: 'Nov 28', levelM: 3.82, flowM3s: 410 },
  { day: 'Nov 29', levelM: 3.91, flowM3s: 432 },
  { day: 'Nov 30', levelM: 4.05, flowM3s: 458 },
  { day: 'Dec 01', levelM: 4.14, flowM3s: 475 },
  { day: 'Dec 02', levelM: 4.22, flowM3s: 492 },
  { day: 'Dec 03', levelM: 4.29, flowM3s: 510 },
  { day: 'Dec 04', levelM: 4.35, flowM3s: 526 },
];

export const DIGITAL_TWIN_HOURLY_UTILITY = [
  { hour: '00:00', waterM3: 1420, powerMw: 78, traffic: 18 },
  { hour: '04:00', waterM3: 1180, powerMw: 71, traffic: 12 },
  { hour: '08:00', waterM3: 2740, powerMw: 108, traffic: 82 },
  { hour: '12:00', waterM3: 2510, powerMw: 114, traffic: 68 },
  { hour: '16:00', waterM3: 2430, powerMw: 111, traffic: 74 },
  { hour: '20:00', waterM3: 2890, powerMw: 122, traffic: 59 },
];

export function buildPartnerTaxiUrl(
  _pickup?: TaxiPresetLocation | { name: string; lat: number; lng: number },
  _destination?: TaxiPresetLocation | { name: string; lat: number; lng: number },
  _lang?: Language
): string {
  return getQajetTaxiUrl();
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}
