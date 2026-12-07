/**
 * Seed of the «Категории мерчантов» reference (source: the business team's
 * spreadsheet). The real backend serves it from GET /merchant-categories.
 */
import type {
  CategoryAcceptance,
  CategoryInstallment,
  CategoryRisk,
  MerchantCategoryGroup,
} from '@uzcard/ui';

type Row = [
  code: string,
  key: string,
  ru: string,
  uz: string,
  mcc: string,
  risk: CategoryRisk,
  acceptance: CategoryAcceptance,
  installment: CategoryInstallment,
  examples: string,
];

// one line per subcategory keeps the table reviewable against the spreadsheet
// prettier-ignore
const CATALOG: [code: string, key: string, ru: string, uz: string, rows: Row[]][] = [
  ['01', 'groceries', 'Продукты питания', 'Oziq-ovqat mahsulotlari', [
    ['01.01', 'supermarkets', 'Продуктовые магазины и супермаркеты', 'Oziq-ovqat doʻkonlari va supermarketlar', '5411', 'low', 'allowed', 'short', 'Супермаркеты, минимаркеты, магазины у дома'],
    ['01.03', 'meat_and_fish', 'Мясо и рыба', 'Goʻsht va baliq', '5422', 'low', 'allowed', 'short', 'Мясные лавки, рыбные магазины'],
    ['01.04', 'bakeries', 'Хлеб и кондитерские изделия', 'Non va qandolat mahsulotlari', '5462', 'low', 'allowed', 'short', 'Пекарни, кондитерские, тортовые'],
    ['01.05', 'dairy', 'Молочная продукция', 'Sut mahsulotlari', '5451', 'low', 'allowed', 'short', 'Магазины молочных продуктов'],
    ['01.06', 'produce', 'Фрукты, овощи, сухофрукты', 'Meva, sabzavot, quruq mevalar', '5499', 'low', 'allowed', 'short', 'Овощные лавки, магазины сухофруктов'],
  ]],
  ['02', 'restaurants', 'Рестораны и кафе', 'Restoranlar va kafelar', [
    ['02.01', 'restaurants', 'Рестораны', 'Restoranlar', '5812', 'low', 'allowed', 'short', 'Рестораны, чайханы'],
    ['02.02', 'cafes', 'Кафе', 'Kafelar', '5812', 'low', 'allowed', 'short', 'Кафе с обслуживанием за столом'],
    ['02.03', 'bars', 'Бары и лаунжи', 'Barlar va launjlar', '5813', 'medium', 'review', 'none', 'Бары, пабы, кальянные'],
    ['02.04', 'catering', 'Кейтеринг', 'Keytering', '5811', 'low', 'allowed', 'full', 'Выездное обслуживание, банкеты'],
  ]],
  ['03', 'apparel', 'Одежда и обувь', 'Kiyim va poyabzal', [
    ['03.01', 'clothing', 'Одежда', 'Kiyim-kechak', '5651', 'low', 'allowed', 'full', 'Магазины женской, мужской и детской одежды'],
    ['03.05', 'shoes', 'Обувь', 'Poyabzal', '5661', 'low', 'allowed', 'full', 'Обувные магазины'],
    ['03.06', 'bags_and_accessories', 'Сумки и аксессуары', 'Sumkalar va aksessuarlar', '5948', 'low', 'allowed', 'full', 'Сумки, кожгалантерея'],
    ['03.07', 'jewelry_and_watches', 'Ювелирные изделия и часы', 'Zargarlik buyumlari va soatlar', '5944', 'medium', 'allowed', 'full', 'Ювелирные салоны, часы'],
    ['03.08', 'baby_goods', 'Товары для мам и малышей', 'Onalar va chaqaloqlar uchun tovarlar', '5641', 'low', 'allowed', 'full', 'Коляски, кроватки, автокресла, детская одежда'],
  ]],
  ['04', 'electronics', 'Электроника и техника', 'Elektronika va texnika', [
    ['04.01', 'electronics', 'Электроника и гаджеты', 'Elektronika va gadjetlar', '5732', 'medium', 'allowed', 'full', 'Магазины электроники, ТВ, аудио'],
    ['04.02', 'mobile_phones', 'Мобильные телефоны', 'Mobil telefonlar', '5732', 'medium', 'allowed', 'full', 'Салоны телефонов и аксессуаров'],
    ['04.03', 'home_appliances', 'Бытовая техника', 'Maishiy texnika', '5722', 'low', 'allowed', 'full', 'Холодильники, кондиционеры, стиральные машины'],
    ['04.04', 'computers_and_software', 'Компьютеры и ПО', 'Kompyuterlar va dasturiy taʼminot', '5734', 'low', 'allowed', 'full', 'Компьютеры, комплектующие, лицензии ПО'],
    ['04.05', 'repair', 'Ремонт электроники', 'Elektronika taʼmiri', '7622', 'low', 'allowed', 'full', 'Сервисные центры, ремонт телефонов'],
    ['04.06', 'used', 'Б/у техника и смартфоны', 'Ishlatilgan texnika va smartfonlar', '5931', 'medium', 'review', 'full', 'Скупки, магазины восстановленной техники'],
  ]],
  ['05', 'home_and_garden', 'Дом и ремонт', 'Uy va taʼmirlash', [
    ['05.01', 'building_materials', 'Строительные материалы', 'Qurilish materiallari', '5211', 'low', 'allowed', 'full', 'Стройрынки, стройматериалы'],
    ['05.02', 'hardware', 'Хозтовары и инструменты', 'Xoʻjalik mollari va asboblar', '5251', 'low', 'allowed', 'full', 'Хозмаги, инструменты'],
    ['05.03', 'furniture', 'Мебель', 'Mebel', '5712', 'medium', 'allowed', 'full', 'Мебельные салоны'],
    ['05.04', 'home_goods', 'Товары для дома и текстиль', 'Uy uchun tovarlar va tekstil', '5719', 'low', 'allowed', 'full', 'Посуда, текстиль, декор'],
    ['05.05', 'plumbing_heating', 'Сантехника и отопление', 'Santexnika va isitish', '5074', 'low', 'allowed', 'full', 'Сантехника, котлы'],
    ['05.06', 'garden', 'Сад и огород', 'Bogʻ va tomorqa', '5261', 'low', 'allowed', 'full', 'Садовые центры, семена, удобрения'],
    ['05.07', 'carpets', 'Ковры и текстиль', 'Gilamlar va tekstil', '5713', 'low', 'allowed', 'full', 'Ковры, паласы, шторы, покрывала'],
    ['05.08', 'renovation', 'Ремонт квартир и подрядчики', 'Kvartira taʼmiri va pudratchilar', '1520', 'medium', 'review', 'full', 'Ремонтные бригады, отделка под ключ'],
    ['05.09', 'solar', 'Солнечные панели и энергосбережение', 'Quyosh panellari va energiya tejash', '1731', 'low', 'allowed', 'full', 'Солнечные станции, инверторы, генераторы'],
  ]],
  ['06', 'health_and_beauty', 'Здоровье и красота', 'Salomatlik va goʻzallik', [
    ['06.01', 'pharmacies', 'Аптеки', 'Dorixonalar', '5912', 'high', 'review', 'none', 'Аптеки, аптечные сети'],
    ['06.02', 'clinics', 'Клиники и медцентры', 'Klinikalar va tibbiyot markazlari', '8011', 'low', 'allowed', 'full', 'Частные клиники, врачи'],
    ['06.03', 'dentistry', 'Стоматология', 'Stomatologiya', '8021', 'low', 'allowed', 'full', 'Стоматологические клиники'],
    ['06.04', 'labs', 'Лаборатории и диагностика', 'Laboratoriyalar va diagnostika', '8071', 'low', 'allowed', 'full', 'Анализы, МРТ, УЗИ'],
    ['06.05', 'optics', 'Оптика', 'Optika', '8043', 'low', 'allowed', 'full', 'Салоны оптики'],
    ['06.06', 'beauty_salons', 'Салоны красоты и барбершопы', 'Goʻzallik salonlari va barbershoplar', '7230', 'low', 'allowed', 'short', 'Парикмахерские, маникюр, барбершопы'],
    ['06.07', 'cosmetics', 'Косметика и парфюмерия', 'Kosmetika va parfyumeriya', '5977', 'low', 'allowed', 'full', 'Магазины косметики'],
    ['06.08', 'spa_massage', 'СПА и массаж', 'SPA va massaj', '7298', 'low', 'allowed', 'short', 'СПА-салоны, массажные кабинеты'],
    ['06.09', 'aesthetics', 'Косметология и эстетическая медицина', 'Kosmetologiya va estetik tibbiyot', '8099', 'medium', 'review', 'full', 'Косметологические клиники, лазер, пересадка волос'],
  ]],
  ['07', 'auto_and_transport', 'Авто и транспорт', 'Avto va transport', [
    ['07.01', 'fuel', 'АЗС и заправки (бензин, газ, метан)', 'Yoqilgʻi quyish shoxobchalari (benzin, gaz, metan)', '5541', 'low', 'allowed', 'short', 'АЗС, АГЗС, метановые заправки'],
    ['07.02', 'auto_parts', 'Автозапчасти и аксессуары', 'Avtoehtiyot qismlar va aksessuarlar', '5533', 'low', 'allowed', 'full', 'Магазины автозапчастей'],
    ['07.03', 'auto_repair', 'СТО и шиномонтаж', 'Avtoservis va shinomontaj', '7538', 'low', 'allowed', 'full', 'Автосервисы, шиномонтаж'],
    ['07.04', 'car_wash', 'Автомойки', 'Avtomoyka', '7542', 'low', 'allowed', 'short', 'Автомойки, детейлинг'],
    ['07.05', 'taxi', 'Такси', 'Taksi', '4121', 'low', 'allowed', 'short', 'Службы такси'],
    ['07.06', 'parking', 'Парковки', 'Avtoturargohlar', '7523', 'low', 'allowed', 'short', 'Платные парковки'],
    ['07.07', 'car_dealers', 'Продажа автомобилей', 'Avtomobil savdosi', '5511', 'low', 'forbidden', 'none', 'Автосалоны, дилеры'],
    ['07.08', 'tires', 'Шины и диски', 'Shinalar va disklar', '5532', 'low', 'allowed', 'full', 'Шинные центры'],
    ['07.09', 'motorcycles', 'Мототехника и электросамокаты', 'Mototexnika va elektrosamokatlar', '5571', 'low', 'allowed', 'full', 'Мотосалоны, электроскутеры, электросамокаты'],
  ]],
  ['08', 'travel', 'Путешествия', 'Sayohat', [
    ['08.01', 'airlines', 'Авиабилеты и авиакомпании', 'Aviachiptalar va aviakompaniyalar', '4511', 'medium', 'allowed', 'full', 'Авиакомпании, продажа билетов'],
    ['08.02', 'railways', 'Ж/д билеты', 'Temir yoʻl chiptalari', '4112', 'low', 'allowed', 'full', 'Железнодорожные перевозки'],
    ['08.03', 'bus_lines', 'Автобусные перевозки', 'Avtobus qatnovlari', '4131', 'low', 'allowed', 'full', 'Междугородние автобусы'],
    ['08.04', 'hotels', 'Гостиницы и хостелы', 'Mehmonxonalar va xostellar', '7011', 'medium', 'allowed', 'full', 'Отели, хостелы, гостевые дома'],
    ['08.05', 'travel_agencies', 'Турагентства', 'Turistik agentliklar', '4722', 'medium', 'allowed', 'full', 'Турфирмы, туроператоры'],
    ['08.06', 'car_rental', 'Аренда автомобилей', 'Avtomobil ijarasi', '7512', 'low', 'allowed', 'full', 'Прокат авто'],
    ['08.07', 'hajj_umrah', 'Хадж и умра', 'Haj va umra', '4722', 'medium', 'review', 'full', 'Паломнические туроператоры'],
  ]],
  ['09', 'education', 'Образование', 'Taʼlim', [
    ['09.01', 'schools', 'Школы', 'Maktablar', '8211', 'low', 'allowed', 'full', 'Частные школы'],
    ['09.02', 'universities', 'Вузы и колледжи', 'Oliy oʻquv yurtlari va kollejlar', '8220', 'low', 'allowed', 'full', 'Университеты, колледжи'],
    ['09.03', 'courses', 'Курсы и учебные центры', 'Kurslar va oʻquv markazlari', '8299', 'medium', 'allowed', 'full', 'Языковые курсы, IT-курсы, репетиторы'],
    ['09.04', 'kindergartens', 'Детские сады', 'Bolalar bogʻchalari', '8351', 'low', 'allowed', 'full', 'Частные детсады, развивающие центры'],
    ['09.05', 'books', 'Книги', 'Kitoblar', '5942', 'low', 'allowed', 'full', 'Книжные магазины'],
    ['09.06', 'stationery', 'Канцтовары', 'Kanselyariya tovarlari', '5943', 'low', 'allowed', 'short', 'Канцелярские магазины'],
    ['09.07', 'driving_schools', 'Автошколы', 'Avtomaktablar', '8299', 'low', 'allowed', 'full', 'Автошколы, курсы вождения'],
  ]],
  ['10', 'entertainment_and_sport', 'Досуг и спорт', 'Hordiq va sport', [
    ['10.01', 'cinemas', 'Кинотеатры', 'Kinoteatrlar', '7832', 'low', 'allowed', 'short', 'Кинотеатры'],
    ['10.02', 'tickets_and_events', 'Концерты, театры, билеты', 'Konsertlar, teatrlar, chiptalar', '7922', 'medium', 'allowed', 'full', 'Театры, билетные операторы'],
    ['10.03', 'fitness', 'Фитнес и спортклубы', 'Fitnes va sport klublari', '7997', 'medium', 'allowed', 'full', 'Фитнес-клубы, бассейны'],
    ['10.04', 'sporting_goods', 'Спорттовары', 'Sport tovarlari', '5941', 'low', 'allowed', 'full', 'Спортивные магазины'],
    ['10.05', 'toys_and_hobbies', 'Игрушки и хобби', 'Oʻyinchoqlar va xobbi', '5945', 'low', 'allowed', 'full', 'Детские игрушки, хобби'],
    ['10.06', 'amusement_parks', 'Парки развлечений', 'Koʻngilochar parklar', '7996', 'low', 'allowed', 'short', 'Аттракционы, развлекательные центры'],
    ['10.07', 'online_games', 'Онлайн-игры и игровые сервисы', 'Onlayn oʻyinlar va oʻyin servislari', '5816', 'medium', 'forbidden', 'none', 'Игровые платформы, внутриигровые покупки'],
    ['10.08', 'bicycles', 'Велосипеды', 'Velosipedlar', '5940', 'low', 'allowed', 'full', 'Веломагазины'],
    ['10.09', 'music_instruments', 'Музыкальные инструменты', 'Musiqa asboblari', '5733', 'low', 'allowed', 'full', 'Музыкальные магазины'],
  ]],
  ['11', 'services', 'Бытовые и бизнес-услуги', 'Maishiy va biznes xizmatlari', [
    ['11.01', 'laundry', 'Химчистка и прачечная', 'Kimyoviy tozalash va kir yuvish', '7216', 'low', 'allowed', 'short', 'Химчистки, прачечные'],
    ['11.02', 'appliance_repair', 'Ремонт бытовой техники', 'Maishiy texnika taʼmiri', '7629', 'low', 'allowed', 'full', 'Мастерские по ремонту'],
    ['11.03', 'photo_and_printing', 'Фото и полиграфия', 'Foto va poligrafiya', '7221', 'low', 'allowed', 'short', 'Фотостудии, печать'],
    ['11.04', 'cleaning', 'Клининг', 'Klining', '7349', 'low', 'allowed', 'short', 'Уборка помещений'],
    ['11.05', 'legal', 'Юридические услуги', 'Yuridik xizmatlar', '8111', 'low', 'allowed', 'full', 'Юристы, нотариусы'],
    ['11.06', 'accounting', 'Бухгалтерия и консалтинг', 'Buxgalteriya va konsalting', '8931', 'low', 'allowed', 'full', 'Бухгалтерские фирмы, аудит'],
    ['11.07', 'courier', 'Курьерская доставка', 'Kuryerlik yetkazib berish', '4215', 'low', 'allowed', 'short', 'Курьерские службы, почта'],
  ]],
  ['12', 'telecom_and_utilities', 'Связь и коммунальные услуги', 'Aloqa va kommunal xizmatlar', [
    ['12.01', 'mobile', 'Мобильная связь', 'Mobil aloqa', '4814', 'low', 'allowed', 'none', 'Операторы связи'],
    ['12.02', 'internet_tv', 'Интернет и ТВ', 'Internet va TV', '4899', 'low', 'allowed', 'none', 'Провайдеры, кабельное ТВ'],
    ['12.03', 'utilities', 'Коммунальные платежи', 'Kommunal toʻlovlar', '4900', 'low', 'allowed', 'none', 'Электричество, газ, вода, вывоз мусора'],
    ['12.04', 'digital_subscriptions', 'Цифровые подписки и контент', 'Raqamli obunalar va kontent', '5815', 'medium', 'allowed', 'none', 'Стриминг, музыка, приложения'],
  ]],
  ['13', 'finance_and_government', 'Финансы и госуслуги', 'Moliya va davlat xizmatlari', [
    ['13.01', 'insurance', 'Страхование', 'Sugʻurta', '6300', 'low', 'allowed', 'full', 'Страховые компании'],
    ['13.02', 'loans', 'Погашение кредитов, МФО', 'Kreditlarni soʻndirish, MMT', '6012', 'medium', 'forbidden', 'none', 'Банки, микрофинансовые организации'],
    ['13.03', 'taxes', 'Налоги', 'Soliqlar', '9311', 'low', 'forbidden', 'none', 'Налоговые платежи'],
    ['13.04', 'fines', 'Штрафы', 'Jarimalar', '9222', 'low', 'forbidden', 'none', 'Штрафы ГАИ и прочие'],
    ['13.05', 'government_services', 'Госпошлины и госуслуги', 'Davlat bojlari va davlat xizmatlari', '9399', 'low', 'forbidden', 'none', 'Госпошлины, ЦГУ'],
    ['13.06', 'charity', 'Благотворительность', 'Xayriya', '8398', 'medium', 'forbidden', 'none', 'Фонды, НКО'],
  ]],
  ['14', 'ecommerce', 'E-commerce', 'Elektron tijorat', [
    ['14.01', 'marketplaces', 'Маркетплейсы', 'Marketpleyslar', '5262', 'medium', 'review', 'full', 'Многопродавцовые онлайн-площадки'],
    ['14.02', 'online_stores', 'Интернет-магазины', 'Internet-doʻkonlar', '5964', 'low', 'allowed', 'full', 'Онлайн-магазины, заказы с доставкой'],
    ['14.03', 'other_retail', 'Прочая розница', 'Boshqa chakana savdo', '5999', 'low', 'allowed', 'full', 'Магазины, не попавшие в другие категории'],
  ]],
  ['15', 'gifts_and_pets', 'Цветы, подарки, животные', 'Gullar, sovgʻalar, uy hayvonlari', [
    ['15.01', 'flowers', 'Цветы', 'Gullar', '5992', 'low', 'allowed', 'short', 'Цветочные магазины, доставка цветов'],
    ['15.02', 'gifts', 'Подарки и сувениры', 'Sovgʻalar va suvenirlar', '5947', 'low', 'allowed', 'full', 'Подарочные, сувенирные лавки'],
    ['15.03', 'pet_supplies', 'Зоотовары', 'Uy hayvonlari uchun tovarlar', '5995', 'low', 'allowed', 'full', 'Зоомагазины, корма'],
    ['15.04', 'veterinary', 'Ветеринарные клиники', 'Veterinariya klinikalari', '0742', 'low', 'allowed', 'full', 'Ветклиники, груминг'],
  ]],
  ['16', 'it_and_software', 'IT и цифровые услуги', 'IT va raqamli xizmatlar', [
    ['16.01', 'saas', 'Разработка ПО и SaaS', 'Dasturiy taʼminot ishlab chiqish va SaaS', '7372', 'low', 'allowed', 'full', 'SaaS-сервисы, IT-аутсорс, разработка'],
    ['16.02', 'hosting', 'Хостинг и облачные сервисы', 'Xosting va bulutli xizmatlar', '4816', 'low', 'allowed', 'full', 'Хостинг, домены, облако'],
    ['16.03', 'advertising', 'Реклама и маркетинг', 'Reklama va marketing', '7311', 'low', 'allowed', 'full', 'Рекламные агентства, SMM'],
  ]],
  ['17', 'real_estate', 'Недвижимость', 'Koʻchmas mulk', [
    ['17.01', 'rent', 'Аренда жилья и коммерческой недвижимости', 'Turar-joy va tijorat koʻchmas mulki ijarasi', '6513', 'low', 'forbidden', 'none', 'Арендодатели, управляющие компании'],
    ['17.02', 'agencies', 'Агентства недвижимости', 'Koʻchmas mulk agentliklari', '6513', 'medium', 'forbidden', 'none', 'Риелторы, застройщики'],
  ]],
  ['18', 'not_for_profit', 'Некоммерческие организации', 'Notijorat tashkilotlar', [
    ['18.01', 'religious', 'Религиозные организации', 'Diniy tashkilotlar', '8661', 'low', 'forbidden', 'none', 'Мечети, церкви, вакф'],
    ['18.02', 'memberships', 'Ассоциации и членские клубы', 'Assotsiatsiyalar va aʼzolik klublari', '8699', 'medium', 'allowed', 'short', 'Профсоюзы, ассоциации, клубы'],
  ]],
  ['19', 'alcohol_and_tobacco', 'Алкоголь и табак', 'Alkogol va tamaki', [
    ['19.01', 'alcohol', 'Алкогольные напитки', 'Alkogolli ichimliklar', '5921', 'medium', 'review', 'none', 'Винные и алкогольные магазины, пивные'],
    ['19.02', 'tobacco', 'Табачная продукция', 'Tamaki mahsulotlari', '5993', 'high', 'review', 'none', 'Табачные магазины, вейп-шопы'],
  ]],
  ['20', 'fast_food', 'Фастфуд и еда навынос', 'Fastfud va olib ketish uchun taomlar', [
    ['20.01', 'fast_food', 'Фастфуд', 'Fastfud', '5814', 'low', 'allowed', 'short', 'Бургерные, лаваш, хот-доги, пицца навынос'],
    ['20.02', 'coffee_shops', 'Кофейни и кофе с собой', 'Qahvaxonalar va olib ketish uchun qahva', '5814', 'low', 'allowed', 'short', 'Кофейни, кофе-точки'],
    ['20.03', 'food_delivery', 'Доставка еды', 'Ovqat yetkazib berish', '5814', 'low', 'allowed', 'short', 'Сервисы и кухни на доставку'],
    ['20.04', 'canteens', 'Столовые и фудкорты', 'Oshxonalar va fudkortlar', '5814', 'low', 'allowed', 'short', 'Столовые, фудкорты в ТЦ'],
  ]],
  ['21', 'weddings', 'Свадьбы и торжества', 'Toʻy va tantanalar', [
    ['21.01', 'banquet_halls', 'Банкетные залы (тойхоны)', 'Toʻyxonalar', '7299', 'medium', 'review', 'full', 'Тойхоны, банкетные залы'],
    ['21.02', 'bridal_salons', 'Свадебные салоны', 'Toʻy salonlari', '5621', 'low', 'allowed', 'full', 'Свадебные платья, костюмы, прокат'],
    ['21.03', 'event_services', 'Организация торжеств', 'Tantanalarni tashkil etish', '7299', 'medium', 'review', 'full', 'Ведущие, музыканты, декор, фото и видео'],
  ]],
  ['99', 'other', 'Прочее', 'Boshqa', [
    ['99.01', 'services', 'Прочие услуги', 'Boshqa xizmatlar', '7299', 'low', 'review', 'short', 'Услуги, не попавшие в другие категории'],
  ]],
];

/** A fresh copy each call, so a mock store can edit it freely. */
export function merchantCategoryCatalog(): MerchantCategoryGroup[] {
  return CATALOG.map(([code, key, ru, uz, rows]) => ({
    code,
    key,
    name: { ru, uz },
    subcategories: rows.map(
      ([subCode, subKey, subRu, subUz, mcc, risk, acceptance, installment, examples]) => ({
        code: subCode,
        key: `${key}.${subKey}`,
        name: { ru: subRu, uz: subUz },
        mcc,
        risk,
        acceptance,
        installment,
        examples,
      }),
    ),
  }));
}
