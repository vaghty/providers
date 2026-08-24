import { ApiError } from '@/api/errors';
import { faDigits } from '@/domain/money';
import { CLIENTS_HOST } from '@/lib/env';

/**
 * Every Persian string in the app lives here. One module means one place to
 * proofread, one place to audit tone, and — if English is ever added — one
 * place to translate.
 */
export const strings = {
  brand: {
    name: 'وقتی',
    panel: 'پنل وقتی',
  },

  nav: {
    home: 'خانه',
    calendar: 'تقویم',
    bookings: 'نوبت‌ها',
    clients: 'مشتری‌ها',
    services: 'خدمات',
    schedule: 'ساعات کاری',
    stats: 'آمار',
    earnings: 'درآمد',
    profile: 'پروفایل',
    subscription: 'اشتراک و اعتبار',
    settings: 'تنظیمات',
    notifications: 'اعلان‌ها',
    more: 'بیشتر',
  },

  notifications: {
    title: 'اعلان‌ها',
    empty: 'هنوز اعلانی برای شما ثبت نشده است.',
    markAllRead: 'همه را خوانده‌شده کن',
    markedNone: 'اعلان خوانده‌نشده‌ای نبود.',
    marked: (n: string) => `${n} اعلان خوانده‌شده شد.`,
    unread: 'خوانده‌نشده',
    unreadCount: (n: string) => `${n} خوانده‌نشده`,
    // Delivery, not readership — a provider who says "nobody told me" is
    // looking for exactly this row.
    deliveryFailed: 'پیامک ارسال نشد',
    deliveryPending: 'در صف ارسال',
    deliveryFailedHint:
      'این پیامک به دست شما نرسیده است. اطلاعات آن اینجا کامل است.',
  },

  walkIn: {
    title: 'ثبت نوبت حضوری',
    open: 'نوبت حضوری',
    intro:
      'برای مشتری‌ای که بدون رزرو آمده است. بدون بیعانه، بدون کارمزد تضمین و بدون کمیسیون — این مشتری را وقتی برای شما پیدا نکرده است.',
    phone: 'شمارهٔ موبایل مشتری',
    phoneHint:
      'الزامی است: تنها شناسهٔ مشتری در وقتی همین شماره است و سابقهٔ این مراجعه به آن وصل می‌شود.',
    name: 'نام مشتری (اختیاری)',
    nameHint:
      'فقط وقتی استفاده می‌شود که این شماره تازه باشد؛ نام مشتری قدیمی بازنویسی نمی‌شود.',
    services: 'خدمات انجام‌شده',
    servicesHint: 'مدت و مبلغ از روی همین‌ها جمع می‌شود.',
    when: 'تاریخ شروع',
    time: 'ساعت',
    whenHint: 'می‌تواند گذشته باشد — ثبت نوبت صبح در وقت ناهار حالت عادی است.',
    total: 'مجموع',
    submit: 'ثبت نوبت',
    done: 'نوبت حضوری ثبت شد.',
    noServices: 'دست‌کم یک خدمت انتخاب کنید.',
    invalidPhone: 'شمارهٔ موبایل درست نیست.',
    noSilentSms: 'برای این نوبت پیامکی ارسال نمی‌شود.',
  },

  /**
   * The money vocabulary.
   *
   * Two distinctions here are the product and must not be blurred at a call
   * site. «ودیعه» is what the client deposited into escrow, and «ضمانت نوبت»
   * is Vaghty's guarantee fee charged to the client on the service price —
   * it is not provider revenue and is not deducted from the service price.
   * And «در انتظار تسویه» (escrowed, not released) is a different thing from
   * «قابل برداشت» (in the wallet, payable): a provider who is shown their sum
   * as one balance and then cannot withdraw it concludes the platform is
   * holding their money arbitrarily.
   */
  money: {
    title: 'درآمد',
    pending: 'در انتظار تسویه',
    pendingHint:
      'مبلغ نوبت‌هایی که انجام شده‌اند اما هنوز مهلت اعتراض مشتری تمام نشده است. این مبلغ نزد وقتی است و به‌زودی به کیف پول شما می‌آید.',
    available: 'قابل برداشت',
    availableHint: 'در کیف پول شما، آماده‌ی واریز در تسویه‌ی بعدی.',
    paidOut: 'واریزشده',
    lifetime: 'درآمد کل',
    platformFee: 'کارمزد وقتی',
    platformFeeHint:
      'مجموع کارمزد و ضمانت نوبتی که وقتی روی رزروهای شما دریافت کرده است.',
    negativeBalance: 'بدهی',
    negativeBalanceHint:
      'به دلیل بازگشت وجه یا جبران خسارت، موجودی کیف پول شما منفی است. تا صفر شدن آن، واریز بعدی انجام نمی‌شود.',

    nextPayout: 'واریز بعدی',
    nextPayoutNone: 'در حال حاضر مبلغی برای واریز وجود ندارد.',
    payoutsTitle: 'تاریخچه واریز',
    payoutsEmpty: 'هنوز واریزی انجام نشده است.',
    payoutPeriod: (from: string, to: string) => `${from} تا ${to}`,
    payoutStatus: { pending: 'در انتظار', paid: 'واریز شده' } as Record<
      string,
      string
    >,

    ledgerTitle: 'گردش کیف پول',
    ledgerEmpty: 'هنوز تراکنشی در کیف پول شما ثبت نشده است.',
    ledgerReason: {
      settlement: 'تسویه نوبت',
      payout: 'واریز به حساب',
      refund: 'بازگشت وجه',
      compensation: 'جبران خسارت',
      commission: 'کارمزد وقتی',
    } as Record<string, string>,

    accountTitle: 'حساب بانکی',
    accountNone: 'برای دریافت واریز، شماره شبا خود را ثبت کنید.',
    accountUnverified:
      'شبا ثبت شده اما هنوز تأیید نشده است. تا تأیید نشود، واریزی انجام نمی‌شود.',
    accountVerified: 'تأیید شده',
    ibanLabel: 'شماره شبا',
    ibanPlaceholder: 'IR۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰',
    ibanHint: 'شبا باید به نام خودتان باشد؛ حساب شخص دیگری تأیید نمی‌شود.',
    nationalCodeLabel: 'کد ملی',
    nationalCodePlaceholder: '۰۰۱۲۳۴۵۶۷۸',
    nationalCodeHint: 'برای تطبیق نام صاحب حساب با هویت شما لازم است.',
    accountSave: 'ثبت شبا',
    accountVerify: 'تأیید حساب',
    accountVerifying: 'در حال تأیید…',
    accountOwner: 'صاحب حساب',
    accountBank: 'بانک',
    accountSaved: 'شماره شبا ثبت شد.',
    accountVerifiedToast: 'حساب بانکی شما تأیید شد.',

    /* The remainder — the part paid at the chair. */
    remainderTitle: 'باقی‌مانده',
    remainderPending: 'پرداخت‌نشده',
    remainderPaidOnline: 'آنلاین پرداخت شد',
    remainderSettledOffline: 'نقدی دریافت شد',
    remainderWaived: 'بخشیده شد',
    remainderNotDue: 'باقی‌مانده‌ای ندارد',
    requestSettlement: 'درخواست پرداخت آنلاین',
    requestSettlementDone: 'لینک پرداخت برای مشتری ارسال شد.',
    markSettledOffline: 'نقدی دریافت کردم',
    markSettledOfflineDone: 'ثبت شد.',
    markSettledOfflineConfirm:
      'تأیید می‌کنید که باقی‌مانده را نقدی از مشتری دریافت کرده‌اید؟ این کار قابل بازگشت نیست.',
  },

  common: {
    save: 'ذخیره',
    saving: 'در حال ذخیره…',
    saved: 'ذخیره شد.',
    cancel: 'انصراف',
    confirm: 'تأیید',
    delete: 'حذف',
    edit: 'ویرایش',
    add: 'افزودن',
    close: 'بستن',
    back: 'بازگشت',
    next: 'بعدی',
    previous: 'قبلی',
    retry: 'تلاش دوباره',
    loading: 'در حال بارگذاری…',
    search: 'جستجو',
    today: 'امروز',
    copy: 'کپی',
    copied: 'کپی شد.',
    optional: 'اختیاری',
    toman: 'تومان',
    minutes: 'دقیقه',
  },

  /**
   * The commission-fairness vocabulary.
   *
   * Every string here exists to answer one question a provider will otherwise
   * ask support: "why was I charged for a client I brought myself?" The
   * roster and the personal links are the two answers, and the anti-abuse
   * rule — a roster entry only counts for bookings made after it was added —
   * is stated on the screen rather than discovered from an invoice. A rule
   * found later reads as the platform moving the goalposts.
   */
  roster: {
    title: 'مشتری‌های خودم',
    tabRoster: 'مشتری‌های خودم',
    tabLinks: 'لینک‌های اختصاصی',
    tabDirectory: 'مشتری‌ها',

    intro:
      'وقتی برای مشتری‌هایی که خودتان آورده‌اید کارمزدی نمی‌گیرد. شماره‌ی آن‌ها را اینجا ثبت کنید تا رزروهایشان بدون کارمزد ثبت شود.',
    ruleTitle: 'یک نکته‌ی مهم',
    rule:
      'ثبت هر شماره فقط روی رزروهای بعد از تاریخ ثبت اثر دارد. رزروهای قبلی مشمول کارمزد باقی می‌مانند.',

    addTitle: 'افزودن شماره',
    addHint:
      'هر شماره در یک خط. می‌توانید فهرست مخاطبان را یک‌جا بچسبانید — شماره‌های تکراری خودشان کنار گذاشته می‌شوند.',
    addPlaceholder: '۰۹۱۲۱۲۳۴۵۶۷\n۰۹۳۵۱۲۳۴۵۶۷',
    addAction: 'ثبت در فهرست',
    labelField: 'برچسب',
    labelHint: 'برای یادداشت خودتان — مثلاً «مشتری‌های سالن قبلی».',

    parsedValid: (n: string) => `${n} شماره‌ی معتبر`,
    parsedDuplicates: (n: string) => `${n} تکراری`,
    parsedInvalid: (n: string) => `${n} ناخوانا`,
    invalidListTitle: 'این خط‌ها خوانده نشد',
    added: (added: string, requested: string) =>
      `از ${requested} شماره، ${added} شماره‌ی تازه ثبت شد.`,
    addedNone:
      'همه‌ی این شماره‌ها از قبل در فهرست بودند. تاریخ ثبت اولیه‌شان تغییر نکرد.',

    listTitle: 'فهرست شما',
    count: (n: string) => `${n} شماره`,
    registeredAt: (date: string) => `ثبت‌شده در ${date}`,
    empty: 'هنوز شماره‌ای ثبت نشده',
    emptyHint:
      'تا وقتی فهرست خالی است، همه‌ی رزروها مشمول کارمزد وقتی هستند — حتی رزرو مشتری‌های قدیمی خودتان.',
    removeTitle: 'حذف از فهرست؟',
    removeBody: (phone: string) =>
      `${phone} از فهرست حذف می‌شود و رزروهای بعدی‌اش مشمول کارمزد خواهد بود. رزروهای ثبت‌شده تغییری نمی‌کنند.`,
    removed: 'شماره از فهرست حذف شد.',

    linksIntro:
      'هر رزروی که از این لینک‌ها بیاید، بدون کارمزد ثبت می‌شود. لینک را در بیو اینستاگرام، استوری یا پیام مستقیم بگذارید.',
    linksTitle: 'لینک‌های شما',
    linkCreate: 'ساخت لینک تازه',
    linkLabelField: 'این لینک را کجا می‌گذارید؟',
    linkLabelHint: 'فقط برای گزارش خودتان — مثلاً «بیو اینستاگرام».',
    linkCreated: 'لینک ساخته شد.',
    linkClicks: (n: string) => `${n} بازدید`,
    linkRevoked: 'باطل‌شده',
    linksEmpty: 'هنوز لینکی نساخته‌اید',
    linksEmptyHint:
      'یک لینک بسازید و هر جا که مشتری‌های خودتان شما را پیدا می‌کنند بگذارید.',
    revokeTitle: 'باطل کردن لینک؟',
    revokeBody:
      'رزروهایی که تا الان از این لینک ثبت شده‌اند بدون کارمزد باقی می‌مانند. فقط رزروهای تازه از این لینک دیگر معاف نخواهند بود.',
    revokeAction: 'باطل کن',
    revoked: 'لینک باطل شد.',
    copyLink: 'کپی لینک',
  },

  stats: {
    title: 'آمار',
    subtitle: 'در بازه‌ی انتخاب‌شده',

    range7: '۷ روز',
    range30: '۳۰ روز',
    range90: '۹۰ روز',
    range365: 'یک سال',
    rangeLabel: 'بازه‌ی زمانی',
    rangeResolved: (from: string, to: string) => `از ${from} تا ${to}`,

    bookings: 'نوبت‌ها',
    completed: 'انجام‌شده',
    cancelled: 'لغوشده',
    noShow: 'غیبت مشتری',
    grossRevenue: 'گردش کل',
    netEarned: 'سهم شما',
    averageTicket: 'میانگین هر نوبت',
    completionRate: 'نرخ انجام',
    noShowRate: 'نرخ غیبت',

    // The two numbers are routinely mistaken for each other, and the gap
    // between them is the commission plus the cancellation splits. Saying so
    // once under the KPI row prevents the support message.
    revenueNote:
      '«گردش کل» قیمت خدماتی است که مشتری پرداخت کرده و «سهم شما» چیزی است که پس از کارمزد و تسویه‌ی لغوها برای شما می‌ماند.',

    trendTitle: 'روند',
    trendBookings: 'نوبت',
    trendRevenue: 'گردش',
    bucketDay: 'روزانه',
    bucketWeek: 'هفتگی',

    topServicesTitle: 'پردرآمدترین خدمات',
    topServicesEmpty: 'در این بازه خدمتی به سرانجام نرسیده است.',
    serviceBookings: (n: string) => `${n} نوبت`,

    hoursTitle: 'ساعت‌های شلوغ',
    hoursEmpty: 'در این بازه نوبتی ثبت نشده است.',
    busiestHour: (hour: number, count: number) =>
      `شلوغ‌ترین ساعت شما ${faDigits(hour)} است — ${faDigits(count)} نوبت.`,
    hourBookings: (hour: number, count: number) =>
      `ساعت ${faDigits(hour)}: ${faDigits(count)} نوبت`,

    clientsTitle: 'مشتری‌ها',
    newClients: 'مشتری تازه',
    returningClients: 'مشتری برگشته',
    distinctClients: 'مشتری یکتا',
    repeatRate: 'نرخ بازگشت',
    // Stated because the number is otherwise ambiguous: "returning" is
    // measured against ever, not against this window.
    newClientNote:
      '«مشتری تازه» یعنی کسی که پیش از این هرگز از شما نوبت نگرفته بود — نه فقط در این بازه.',

    empty: 'در این بازه داده‌ای نیست',
    emptyHint: 'بازه‌ی بلندتری را انتخاب کنید یا تا ثبت اولین نوبت‌ها صبر کنید.',
  },

  crm: {
    intro:
      'هر کسی که تا حالا از شما نوبت گرفته، اینجاست — با تعداد مراجعه، ارزش کل و غیبت‌ها.',
    searchLabel: 'جست‌وجو',
    searchPlaceholder: 'نام یا شماره',
    sortLabel: 'مرتب‌سازی',
    sortRecent: 'آخرین مراجعه',
    sortVisits: 'بیشترین مراجعه',
    sortValue: 'بیشترین ارزش',
    sortName: 'نام',

    visits: (n: string) => `${n} مراجعه`,
    lifetimeValue: 'ارزش کل',
    noShows: (n: string) => `${n} غیبت`,
    lastVisit: (date: string) => `آخرین مراجعه: ${date}`,
    neverVisited: 'هنوز مراجعه‌ای ثبت نشده',
    noName: 'بدون نام',

    empty: 'هنوز مشتری‌ای ندارید',
    emptyHint: 'با ثبت اولین نوبت، مشتری اینجا نمایش داده می‌شود.',
    noResults: 'مشتری‌ای با این مشخصات پیدا نشد',

    detailTitle: 'پرونده‌ی مشتری',
    back: 'بازگشت به فهرست',
    historyTitle: 'نوبت‌های اخیر',
    historyEmpty: 'نوبتی ثبت نشده است.',
    historyBounded: 'فقط نوبت‌های اخیر نمایش داده می‌شود.',

    onRoster: 'در فهرست مشتری‌های خودم',
    onRosterHint: 'رزروهای این شماره مشمول کارمزد نمی‌شود.',
    notOnRoster: 'در فهرست مشتری‌های خودم نیست',

    credibilityTitle: 'اعتبار مشتری',
    // The tier is platform-wide, and a provider reading it on their own CRM
    // will otherwise assume it describes their relationship with this person.
    credibilityNote:
      'این رتبه از رفتار مشتری در کل وقتی می‌آید، نه فقط نزد شما.',
    credibilityFloor: (percent: string) =>
      `حداقل ودیعه‌ی این مشتری ${percent}٪ است.`,
    credibilityNoFloor: 'حداقل ودیعه‌ی ویژه‌ای برای این مشتری تعیین نشده.',
  },

  auth: {
    title: 'ورود به پنل',
    subtitle: 'شماره موبایلی که با آن ثبت‌نام کرده‌اید را وارد کنید.',
    phoneLabel: 'شماره موبایل',
    phonePlaceholder: '۰۹۱۲۳۴۵۶۷۸۹',
    phoneInvalid: 'شماره موبایل معتبر نیست.',
    sendCode: 'ارسال کد',
    codeLabel: 'کد تأیید',
    codeHint: (phone: string) => `کد پیامک‌شده به ${phone} را وارد کنید.`,
    codeInvalid: 'کد باید ۵ رقم باشد.',
    verify: 'ورود',
    editPhone: 'تغییر شماره',
    resend: 'ارسال دوباره کد',
    resendIn: (seconds: string) => `ارسال دوباره تا ${seconds}`,
    logout: 'خروج از حساب',
    logoutConfirm: 'از حساب خود خارج می‌شوید؟',
  },

  // Copy follows the positioning in docs/final-product-en.md §2: lead with the
  // no-show wedge, not with "we have a calendar" — every competitor has a
  // calendar. The differentiator is enforceable no-show economics.
  landing: {
    navLogin: 'ورود به پنل',
    navStart: 'شروع کنید',

    heroEyebrow: 'مخصوص آرایشگرها و متخصص‌های مستقل',
    heroTitle: 'حتی وقتی نمیان، پولت رو می‌گیری.',
    heroBody:
      'وقتی، جای دفتر و دایرکت را می‌گیرد: مشتری از لینک شما نوبت می‌گیرد، همان لحظه آنلاین پرداخت می‌کند و جای او قفل می‌شود. اگر نیامد یا دیر لغو کرد، پول شما محفوظ است.',
    heroCta: 'رایگان شروع کنید',
    heroSecondary: 'قبلاً ثبت‌نام کرده‌اید؟ ورود',
    heroNote: 'بدون اشتراک ماهانه — بدون هزینه راه‌اندازی.',

    problemTitle: 'یک نوبت خالی، یک ساعت از دست‌رفته است',
    problemBody:
      'وقتی مشتری نمی‌آید، آن ساعت دیگر برنمی‌گردد. نه می‌توانید آن را بفروشید، نه جبرانش کنید. تنها راه واقعی، پرداخت پیش از نوبت است.',
    problemStats: [
      { value: '۰', label: 'اشتراک ماهانه' },
      { value: '۱۰۰٪', label: 'قیمت خدمت برای شما' },
      { value: '۲۴/۷', label: 'نوبت‌گیری بدون تماس' },
    ],

    howTitle: 'در سه قدم راه می‌افتید',
    howSteps: [
      {
        title: 'خدمات و ساعات کاری‌تان را وارد کنید',
        body: 'نام خدمت، مدت زمان و قیمت. ساعات کاری هفته را یک بار تنظیم می‌کنید.',
      },
      {
        title: 'لینک اختصاصی‌تان را بگیرید',
        // Interpolated, not spelled out: this example named vaghty.com while
        // the real link was built from CLIENTS_BASE_URL, and the two stopped
        // agreeing when the booking app moved to its own subdomain.
        body: `یک نشانی کوتاه مثل ${CLIENTS_HOST}/reza که در بیوی اینستاگرام یا واتساپ می‌گذارید.`,
      },
      {
        title: 'مشتری نوبت می‌گیرد و پرداخت می‌کند',
        body: 'تقویم شما زنده به‌روز می‌شود. دو نفر هرگز یک ساعت را نمی‌گیرند.',
      },
    ],

    featuresTitle: 'همه چیزی که برای اداره روزتان لازم دارید',
    features: [
      {
        title: 'تقویم زنده',
        body: 'نمای روز، هفته و ماه. هر نوبت با مدت واقعی‌اش روی تقویم نشسته است.',
      },
      {
        title: 'محافظت از عدم حضور',
        body: 'مشتری پیش از نوبت پرداخت می‌کند. اگر نیامد، سهم شما پرداخت می‌شود.',
      },
      {
        title: 'مدیریت خدمات و قیمت',
        body: 'قیمت، مدت و پیش‌پرداخت هر خدمت را خودتان تعیین می‌کنید.',
      },
      {
        title: 'ساعات کاری و مرخصی',
        body: 'ساعات هفتگی، تعطیلی یک‌روزه و بستن بازه‌های خاص.',
      },
      {
        title: 'پرونده مشتری‌ها',
        body: 'ببینید چه کسی مشتری همیشگی است و چه کسی مدتی است نیامده.',
      },
      {
        title: 'گزارش درآمد',
        body: 'درآمد هر هفته، سهم شما و زمان تسویه — همه در یک صفحه.',
      },
    ],

    pricingTitle: 'هزینه‌اش چقدر است؟',
    pricingBody:
      'وقتی اشتراک ماهانه ندارد. به ازای هر نوبتی که واقعاً رزرو و پرداخت شود، ۵۰٬۰۰۰ تومان کارمزد ثابت دریافت می‌شود — و این مبلغ را مشتری پرداخت می‌کند، نه شما.',
    pricingPoints: [
      'قیمت خدمت شما دست‌نخورده به شما می‌رسد.',
      'کارمزد به صورت یک ردیف جداگانه به مشتری نمایش داده می‌شود.',
      'نوبت خالی یا لغوشده، کارمزدی ندارد.',
    ],
    pricingFeeLabel: 'کارمزد هر نوبت',
    pricingFeeValue: '۵۰٬۰۰۰ تومان',
    pricingFeeNote: 'پرداخت توسط مشتری',

    faqTitle: 'سؤال‌های پرتکرار',
    faq: [
      {
        q: 'اگر مشتری نیاید، تکلیف پول چه می‌شود؟',
        a: 'مبلغ خدمت به شما پرداخت می‌شود. پرداخت پیش از نوبت انجام شده و عدم حضور مشتری از سهم شما کم نمی‌کند.',
      },
      {
        q: 'اگر مشتری زودتر لغو کند چه؟',
        a: 'اگر بیش از چهار ساعت مانده به نوبت لغو کند، کل مبلغ به او بازگردانده می‌شود. اگر دیرتر لغو کند، بخش عمده مبلغ برای شما می‌ماند.',
      },
      {
        q: 'اگر خودم مجبور شوم نوبتی را لغو کنم؟',
        a: 'کل مبلغ به مشتری بازمی‌گردد و کارمزدی هم دریافت نمی‌شود.',
      },
      {
        q: 'پول کی به دستم می‌رسد؟',
        a: 'پس از مشخص‌شدن نتیجه هر نوبت، سهم شما آزاد و تسویه می‌شود. وضعیت هر پرداخت را در صفحه درآمد می‌بینید.',
      },
      {
        q: 'برای شروع به چه چیزی نیاز دارم؟',
        a: 'فقط یک شماره موبایل. با کد پیامکی وارد می‌شوید و در چند دقیقه پروفایل‌تان آماده است.',
      },
    ],

    finalTitle: 'همین امروز لینک نوبت‌دهی‌تان را بسازید',
    finalBody: 'ثبت‌نام رایگان است و کمتر از سه دقیقه طول می‌کشد.',
    footerNote: 'وقتی — رزرو آنلاین نوبت برای متخصص‌های مستقل',
  },

  payments: {
    disabledTitle: 'پرداخت آنلاین هنوز فعال نیست',
    disabledBody:
      'تا زمانی که درگاه پرداخت فعال شود، فقط خدمات رایگان شما قابل رزرو هستند. خدمات دارای قیمت در صفحه عمومی نمایش داده می‌شوند اما مشتری نمی‌تواند آن‌ها را رزرو کند.',
    // Re-read on Day 8 against what is now true: walk-in booking shipped on
    // Day 7, so «create a zero-price service» is no longer the only way to
    // record a booking today — and telling a provider to distort their price
    // list when they no longer have to is bad advice, not just stale copy.
    disabledHint:
      'برای ثبت نوبت‌های حضوری می‌توانید از «ثبت نوبت حضوری» استفاده کنید؛ این مسیر به پرداخت آنلاین نیازی ندارد.',
    notBookable: 'فعلاً غیرقابل رزرو',
    free: 'رایگان',
    freeNoFee: 'بدون کارمزد',
  },

  profile: {
    subtitle: 'آنچه مشتری در صفحه‌ی عمومی شما می‌بیند.',
    editorTitle: 'اطلاعات صفحه‌ی عمومی',
    displayName: 'نام کسب‌وکار',
    displayNameHint: 'همین نام در نتایج جستجو و بالای صفحه‌ی شما دیده می‌شود.',
    category: 'دسته‌بندی',
    bio: 'معرفی',
    bioHint: 'یکی دو خط دربارهٔ کارتان. مشتری تازه معمولاً همین را می‌خواند.',
    address: 'نشانی',
    addressHint: 'نشانی دقیق؛ مشتری با همین شما را پیدا می‌کند.',
    save: 'ذخیره',
    saving: 'در حال ذخیره…',
    saved: 'تغییرات ذخیره شد.',
    previewTitle: 'پیش‌نمایش عمومی',
    previewHint:
      'دقیقاً همان چیزی که یک مشتری بدون ورود به حساب می‌بیند — نه بیشتر.',
    previewOpen: 'باز کردن صفحه‌ی عمومی',
    previewRefresh: 'به‌روزرسانی پیش‌نمایش',
    previewEmpty: 'صفحه‌ی عمومی شما هنوز چیزی برای نمایش ندارد.',
    previewNoServices: 'هنوز خدمتی برای نمایش ثبت نشده است.',
    previewNoPhotos: 'هنوز تصویری بارگذاری نشده است.',
    previewNoBio: 'معرفی ننوشته‌اید.',
    previewNoAddress: 'نشانی ثبت نشده است.',
    previewNoReviews: 'هنوز نظری ثبت نشده است.',
    // Not «۰ از ۵»: a new business with no reviews must never render as a
    // zero-star one, and the server sends null precisely so we do not.
    rating: (average: string, count: string) => `${average} از ۵ (${count} نظر)`,
    fromPrice: (percent: string) => `پیش‌پرداخت از ${percent}`,
  },

  subscription: {
    subtitle: 'پلن شما و اعتبارهایی که در اختیار دارید.',
    title: 'اشتراک',
    // 501 is «switched off», not «broken». A provider told the panel failed
    // calls support; one told the feature is not on yet has been told the
    // truth.
    featureOff:
      'این بخش هنوز برای شما فعال نشده است. به‌محض فعال‌شدن، همین‌جا در دسترس خواهد بود.',
    currentTitle: 'پلن فعلی',
    plansTitle: 'پلن‌ها',
    plansEmpty: 'فعلاً پلنی برای انتخاب وجود ندارد.',
    creditsTitle: 'اعتبارها',
    creditsHint:
      'اعتبار پیامک و اعتبار دیده‌شدن. این‌ها مستقل از پلن هم قابل خریدند.',
    smsCredits: 'اعتبار پیامک',
    visibilityCredits: 'اعتبار دیده‌شدن',
    free: 'رایگان',
    perMonth: (amount: string) => `${amount} در ماه`,
    included: (sms: string, visibility: string) =>
      `${sms} پیامک و ${visibility} اعتبار دیده‌شدن در هر دوره`,
    currentPlan: 'پلن فعلی شما',
    choose: 'انتخاب این پلن',
    subscribed: 'پلن شما تغییر کرد.',
    confirmTitle: 'تغییر پلن',
    confirmBody: (name: string, price: string) =>
      `با انتخاب «${name}»، مبلغ ${price} همین حالا از کیف پول شما کسر می‌شود و یک دوره‌ی یک‌ماهه آغاز می‌شود.`,
    cancel: 'قطع تمدید خودکار',
    cancelTitle: 'قطع تمدید خودکار',
    cancelBody:
      'دوره‌ای که پرداخت کرده‌اید تا پایانش برقرار می‌ماند؛ فقط تمدید خودکار انجام نمی‌شود.',
    cancelConfirm: 'قطع تمدید',
    cancelled: 'تمدید خودکار قطع شد.',
    renewalOff: 'بدون تمدید خودکار',
    renewsOn: (date: string) => `تمدید خودکار در ${date}`,
    endsOn: (date: string) => `تا ${date} فعال است`,
    planName: {
      free: 'رایگان',
      pro: 'حرفه‌ای',
      chain: 'زنجیره‌ای',
    } as Record<string, string>,
    status: {
      trialing: 'دوره‌ی آزمایشی',
      active: 'فعال',
      expired: 'منقضی',
      suspended: 'تعلیق‌شده',
    } as Record<string, string>,
  },

  photos: {
    title: 'تصاویر نمونه‌کار',
    coverHint:
      'اولین تصویر، تصویر اصلی صفحه‌ی شماست — همان که در نتایج جستجو و در پیش‌نمایش لینک دیده می‌شود.',
    add: 'افزودن تصویر',
    uploaded: 'تصویر اضافه شد.',
    deleted: 'تصویر حذف شد.',
    cover: 'تصویر اصلی',
    makeCover: 'تصویر اصلی',
    moveEarlier: (n: string) => `انتقال تصویر ${n} به عقب`,
    moveLater: (n: string) => `انتقال تصویر ${n} به جلو`,
    remove: 'حذف تصویر',
    removeTitle: 'حذف تصویر؟',
    removeBody: 'این تصویر از صفحه‌ی عمومی شما برداشته می‌شود.',
    removeCoverBody:
      'این تصویر اصلی صفحه‌ی شماست. با حذف آن، تصویر بعدی جای آن را می‌گیرد.',
    empty: 'هنوز تصویری اضافه نشده',
    emptyHint:
      'چند نمونه از کارتان را اضافه کنید. صفحه‌ای که تصویر دارد بیشتر رزرو می‌گیرد.',
  },

  /** The month view. Separate from `calendar`, which is the phone-sync card. */
  month: {
    gridLabel: 'نمای ماهانه',
    dayOff: 'تعطیل',
    dayOffShort: 'تعطیل',
    bookingCount: (n: string) => `${n} نوبت`,
    noBookings: 'بدون نوبت',
  },

  calendar: {
    title: 'همگام‌سازی با تقویم گوشی',
    body: 'نوبت‌هایتان به‌صورت خودکار در تقویم آیفون، اندروید یا گوگل نمایش داده می‌شوند.',
    enable: 'فعال‌سازی همگام‌سازی',
    enabling: 'در حال فعال‌سازی…',
    subscribe: 'افزودن به تقویم گوشی',
    copyUrl: 'کپی نشانی',
    urlLabel: 'نشانی اشتراک تقویم',
    secretWarning:
      'این نشانی مثل یک کلید است — هرکس آن را داشته باشد می‌تواند برنامه نوبت‌های شما را ببیند. آن را عمومی منتشر نکنید.',
    howTitle: 'چطور اضافه کنم؟',
    howIos:
      'آیفون: روی «افزودن به تقویم گوشی» بزنید و اشتراک را تأیید کنید. سپس در تنظیمات › برنامه‌ها › تقویم › حساب‌ها › اشتراک‌ها، بازه به‌روزرسانی را روی «هر ۵ دقیقه» بگذارید.',
    howAndroid:
      'اندروید: نشانی را کپی کنید و در calendar.google.com › افزودن تقویم › از طریق نشانی وب، آن را وارد کنید. تقویم گوگل ممکن است تا ۲۴ ساعت برای به‌روزرسانی زمان ببرد.',
    latencyTitle: 'یک نکته مهم',
    latencyBody:
      'به‌روزرسانی تقویم به گوشی شما بستگی دارد، نه به ما. آیفون معمولاً هر چند دقیقه به‌روزرسانی می‌کند، اما تقویم گوگل گاهی تا ۲۴ ساعت طول می‌دهد. برای همین یادآوری نوبت‌ها را با پیامک می‌فرستیم — به آن تکیه کنید، نه به هشدار تقویم.',
    rotate: 'ساخت نشانی جدید',
    rotateTitle: 'ساخت نشانی جدید',
    rotateBody:
      'نشانی فعلی از کار می‌افتد و همه دستگاه‌هایی که تقویم را اضافه کرده‌اند دیگر به‌روزرسانی نمی‌شوند. باید نشانی جدید را دوباره روی هر دستگاه اضافه کنید.',
    disable: 'غیرفعال کردن',
    disableTitle: 'غیرفعال کردن همگام‌سازی',
    disableBody:
      'نشانی اشتراک از کار می‌افتد و نوبت‌های شما دیگر در تقویم گوشی به‌روز نمی‌شوند. نوبت‌های ثبت‌شده تغییری نمی‌کنند.',
  },

  errors: {
    NETWORK_ERROR: 'ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.',
    UNKNOWN: 'خطای غیرمنتظره‌ای رخ داد.',
    VALIDATION_ERROR: 'اطلاعات واردشده معتبر نیست.',
    UNAUTHORIZED: 'برای ادامه دوباره وارد شوید.',
    FORBIDDEN: 'به این بخش دسترسی ندارید.',
    FORBIDDEN_NOT_OWNER: 'این مورد متعلق به شما نیست.',
    NOT_FOUND: 'موردی پیدا نشد.',
    PROVIDER_NOT_FOUND: 'حساب شما پیدا نشد.',
    USERNAME_TAKEN: 'این نام کاربری قبلاً گرفته شده است.',
    USERNAME_ALREADY_SET: 'نام کاربری قبلاً تعیین شده و قابل تغییر نیست.',
    USERNAME_RESERVED: 'این نام کاربری رزرو شده است.',
    SLOT_UNAVAILABLE: 'این زمان دیگر خالی نیست.',
    PAYMENTS_DISABLED:
      'پرداخت آنلاین هنوز فعال نشده است. فعلاً فقط خدمات رایگان قابل رزرو هستند.',
    PAYMENT_NOT_REQUIRED: 'این نوبت رایگان است و نیازی به پرداخت ندارد.',
    HOLD_EXPIRED: 'مهلت این رزرو تمام شده است.',
    INVALID_STATE_TRANSITION: 'این عملیات در وضعیت فعلی نوبت ممکن نیست.',
    CANCEL_WINDOW_CLOSED: 'مهلت لغو این نوبت گذشته است.',
    OUTCOME_TOO_EARLY: 'هنوز زمان ثبت نتیجه این نوبت نرسیده است.',
    OUTCOME_WINDOW_CLOSED: 'مهلت ثبت نتیجه این نوبت گذشته است.',
    PHOTO_LIMIT_REACHED: 'به سقف تعداد عکس‌ها رسیده‌اید.',
    INVALID_FILE_TYPE: 'فقط تصویر JPG، PNG یا WEBP قابل بارگذاری است.',
    FILE_TOO_LARGE: 'حجم فایل بیش از حد مجاز است.',
    EXCEPTION_IN_PAST: 'نمی‌توانید برای گذشته مرخصی ثبت کنید.',
    WORKING_HOURS_OVERLAP: 'بازه‌های ساعت کاری با هم تداخل دارند.',
    DATE_OUT_OF_RANGE: 'این تاریخ خارج از بازه مجاز است.',
    OTP_INVALID: 'کد واردشده درست نیست.',
    OTP_EXPIRED: 'مهلت کد تمام شده است. دوباره درخواست دهید.',
    TOO_MANY_REQUESTS: 'درخواست‌های شما زیاد بود. کمی بعد دوباره تلاش کنید.',
    INTERNAL_SERVER_ERROR: 'خطایی در سرور رخ داد. کمی بعد دوباره تلاش کنید.',
  } as Record<string, string>,

  // The five platform-wide credibility tiers, in the words a PROVIDER reads
  // on a client's file. Deliberately descriptive rather than judgemental:
  // the provider is being told what terms apply, not asked for a verdict.
  credibilityTier: {
    new: 'تازه‌وارد',
    good: 'خوش‌حساب',
    watch: 'زیر نظر',
    restricted: 'پیش‌پرداخت کامل',
    suspended: 'معلق',
  },

  status: {
    held: 'در انتظار پرداخت',
    confirmed: 'تأییدشده',
    completed: 'انجام‌شده',
    no_show_client: 'عدم حضور مشتری',
    no_show_provider: 'عدم حضور شما',
    cancelled_client: 'لغو توسط مشتری',
    cancelled_provider: 'لغو توسط شما',
  },

  category: {
    barber: 'آرایشگر',
    tattoo_artist: 'تتوکار',
    makeup_artist: 'آرایشگر عروس',
    other: 'سایر',
  },

  weekday: {
    // Indexed 0 = Sunday … 6 = Saturday, matching the backend's dayOfWeek and
    // domain/time.ts `tehranWeekday`.
    long: [
      'یکشنبه',
      'دوشنبه',
      'سه‌شنبه',
      'چهارشنبه',
      'پنجشنبه',
      'جمعه',
      'شنبه',
    ],
    short: ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'],
  },

  pwa: {
    updateTitle: 'نسخهٔ جدید آماده است',
    updateBody: 'برای اعمال تغییرات، پنل دوباره بارگذاری می‌شود.',
    updateAction: 'بروزرسانی',
    updateDismiss: 'بعداً',
    offline: 'اتصال اینترنت برقرار نیست — اطلاعات ممکن است به‌روز نباشد.',
    installTitle: 'پنل را روی گوشی‌ات نصب کن',
    installBody: 'دسترسی سریع از صفحهٔ اصلی گوشی، بدون مرورگر.',
    installAction: 'نصب',
    installDismiss: 'نه، ممنون',
    // — Install guide —
    // Quoted labels stay in English wherever iOS or Chrome renders them in
    // English regardless of device locale. Translating them would leave the
    // provider hunting for a menu item that does not exist.
    guideTitle: 'افزودن پنل به صفحهٔ اصلی',
    guideOpen: 'راهنمای نصب روی گوشی',
    guideClose: 'باشه',

    stepsTitle: 'مرحله‌به‌مرحله',

    iosSafari1: 'در نوار پایین Safari، دکمهٔ اشتراک‌گذاری را بزنید.',
    iosSafari2: 'کمی پایین بروید و «Add to Home Screen» را انتخاب کنید.',
    iosSafari3: 'در بالای صفحه روی «Add» بزنید.',

    iosOtherTitle: 'اول این صفحه را در Safari باز کنید',
    iosOther1: 'دکمهٔ منو (⋯) در گوشهٔ صفحه را بزنید.',
    iosOther2: '«Open in Safari» یا «باز کردن در Safari» را انتخاب کنید.',
    iosOther3: 'بعد از باز شدن Safari، دوباره همین راهنما را باز کنید.',
    iosOtherNote:
      'افزودن به صفحهٔ اصلی فقط در Safari ممکن است — مرورگرهای داخل تلگرام و اینستاگرام این امکان را ندارند.',

    androidChrome1: 'دکمهٔ منو (⋮) در گوشهٔ بالای مرورگر را بزنید.',
    androidChrome2:
      '«Install app» یا «Add to Home screen» را انتخاب کنید. اگر دکمهٔ «نصب» بالا را زدید، همین کافی است.',
    androidChrome3: 'روی «Install» یا «Add» بزنید.',

    androidOtherTitle: 'اول این صفحه را در Chrome باز کنید',
    androidOther1: 'دکمهٔ منو (⋮) در گوشهٔ صفحه را بزنید.',
    androidOther2: '«Open in browser» یا «باز کردن در مرورگر» را انتخاب کنید.',
    androidOther3: 'بعد از باز شدن Chrome، دوباره همین راهنما را باز کنید.',
    androidOtherNote:
      'مرورگرهای داخل تلگرام و اینستاگرام امکان افزودن به صفحهٔ اصلی را ندارند.',

    desktop1: 'در نوار آدرس مرورگر، آیکون نصب را بزنید.',
    desktop2: 'اگر آن را نمی‌بینید، از منوی مرورگر «Install» را انتخاب کنید.',
    desktopNote:
      'روی کامپیوتر هم کار می‌کند؛ پنل نصب‌شده بدون نوار مرورگر باز می‌شود.',

    installedTitle: 'نصب شده است',
    installedBody: 'پنل از صفحهٔ اصلی باز می‌شود. چیزی برای انجام نمانده.',

    benefitsTitle: 'بعد از نصب چه فرقی می‌کند؟',
    benefitFast: 'سریع‌تر باز می‌شود؛ برای پنلی که روزی چند بار باز می‌کنی مهم است.',
    benefitOffline:
      'با اینترنت ضعیف یا قطع، پنل باز می‌شود و آخرین نوبت‌هایی که دیده‌ای را نشان می‌دهد.',
    benefitFullscreen: 'تمام‌صفحه و بدون نوار مرورگر؛ فضای بیشتری برای تقویم.',
    benefitCounter: 'روی گوشی یا تبلت پیشخوان، یک ضربه تا تقویم روز.',

    tipsTitle: 'نکته‌ها',
    tipUpdate:
      'هر وقت پیام «نسخهٔ جدید آماده است» را دیدی، روی «بروزرسانی» بزن تا آخرین نسخه را داشته باشی.',
    tipOfflineStale:
      'وقتی نوار «اتصال اینترنت برقرار نیست» را می‌بینی، نوبت‌های تازه هنوز نیامده‌اند — تا برگشتن اتصال روی این اطلاعات تصمیم نگیر.',
    tipReminders:
      'نصب پنل جای پیامک‌های یادآوری را نمی‌گیرد؛ یادآوری‌ها همچنان پیامکی ارسال می‌شوند.',
  },
} as const;

export function errorMessage(code: string, fallback?: string): string {
  return strings.errors[code] ?? fallback ?? 'خطای غیرمنتظره‌ای رخ داد.';
}

/**
 * Turns anything thrown by the api layer into copy safe to show a provider.
 * Backend messages are already Persian (the client sends `x-lang: fa`), so an
 * unmapped code still renders something meaningful rather than a generic wall.
 */
export function describeError(cause: unknown): string {
  if (cause instanceof ApiError) {
    return errorMessage(String(cause.code), cause.message);
  }
  return errorMessage('UNKNOWN');
}
