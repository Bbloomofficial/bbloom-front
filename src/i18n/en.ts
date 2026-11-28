import type { Dict } from './types'
import { legal } from './legal.en'

export const en: Dict = {
  meta: {
    title: 'bbloom - Grow your business',
    description:
      'bbloom helps small businesses attract more customers. We offer business owners a website tailored to their business, along with social media advertising.',
  },

  nav: {
    services: 'Services',
    templates: 'Templates',
    pricing: 'Pricing',
    about: 'About',
    contact: 'Contact',
    cta: 'Get in touch',
    signIn: 'Sign in',
    dashboard: 'My websites',
    register: 'Sign up',
    start: 'Create your website',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    close: 'Close',
    skipToContent: 'Skip to content',
    home: 'bbloom home',
  },

  theme: { toLight: 'Switch to light theme', toDark: 'Switch to dark theme' },

  password: { show: 'Show password', hide: 'Hide password' },

  language: { label: 'Change language' },

  whatsapp: { label: 'Message us on WhatsApp' },

  hero: {
    eyebrow: 'Ads + websites for your businesses',
    titleLine1: 'Grow your business,',
    titleLine2: 'get more customers.',
    subtitle:
      'bbloom helps small businesses attract more customers. We offer business owners a website tailored to their business, along with social media advertising.',
    primaryCta: 'Get in touch',
    secondaryCta: 'See what we do',
    showcase: {
      adLabel: 'Your ad',
      handle: '@yourbusiness',
      siteLabel: 'Your website',
      siteUrl: 'yourbusiness.com',
    },
  },

  problem: {
    title: "The main challenge for a small business isn't only marketing — it's strategic clarity.",
    description:
      'You look after the business, we look after the marketing. We build advertising focused on results and show you what works, what does not, and where your resources should go.',
    items: [
      {
        title: 'You post, but you see no results',
        body: 'Publishing posts on its own is not enough — your content never reaches every potential customer.',
      },
      {
        title: 'Your website loses customers',
        body: 'If your website is slow, awkward or confusing, customers will simply go somewhere else.',
      },
      {
        title: 'You do not know what drives results',
        body: 'You are doing a lot of things, but you do not know what actually works, so it is hard to tell what to keep and what to change.',
      },
    ],
  },

  servicesSection: {
    eyebrow: 'What we do',
    title: 'Everything you need to be found and chosen',
    seeAll: 'See all services',
  },

  process: {
    eyebrow: 'How it works',
    title: 'From first conversation to first customers in four steps',
    pageTitle: 'Simple and transparent',
  },

  faqSection: {
    eyebrow: 'FAQ',
    title: 'Questions we get asked a lot',
    beforeYouAsk: 'Before you ask',
    pricingQuestions: 'Pricing questions',
  },

  ctaBand: {
    title: 'Ready to get more customers?',
    description:
      'Tell us about your business and we will tell you what steps we would take to make it work — whether you end up working with us or not.',
    primary: 'Get in touch',
    secondary: 'See pricing',
    aboutTitle: "Let's grow your business together",
    pricingTitle: 'Not sure which plan fits?',
    pricingDescription:
      'Tell us about your business and we will recommend the smallest plan that gets you results.',
  },

  servicesPage: {
    eyebrow: 'Services',
    title: 'Ads that get seen. Websites that get chosen.',
    description:
      'Pick one piece or let us run the whole thing. Everything is built around one measurement: how many new customers you get.',
  },

  pricingPage: {
    eyebrow: 'Pricing',
    title: 'Build free. Pay when you grow.',
    description:
      'Create your website and publish it free at bbloom.ge — no card required. Upgrade when you want your own domain or features like order management and customer accounts.',
    freeTierIntro:
      'Every website starts free. Pick a template, fill in your products and photos, and go live on a bbloom.ge address in minutes. Upgrade when you need more.',
    mostPopular: 'Most popular',
    comingSoon: 'Coming soon',
    comingSoonCta: 'Coming soon',
    firstPurchaseMonthPrefix: 'first month',
    firstPurchaseYearPrefix: 'first year',
    firstPurchaseMonth: (percent) => `${percent}% off your first month`,
    firstPurchaseYear: (percent) => `${percent}% off your first year`,
    perMonth: 'per month',
    perYear: 'per year',
    signUp: 'Get started',
    contactUs: 'Contact us',
    loading: 'Loading plans…',
    loadFailed: 'We could not load the plans just now. Please try again shortly.',
    note: 'Your advertising budget is separate and paid directly to Meta. Contact us if you would like us to build the site for you.',
  },

  templatesPage: {
    eyebrow: 'Templates',
    title: 'Fifteen websites. Pick the one that fits.',
    description:
      'Every template below is a real, working website — not a mockup. Open any demo, scroll it, filter the catalogue, try it on your phone. For businesses and for people advertising themselves alike, yours is built on the same foundation with your photos and your words.',
    filterAll: 'All templates',
    flagship: 'Our best work',
    viewDemo: 'Open live demo',
    useTemplate: 'Start with this template',
    demoPending: 'Demo coming soon',
    previewAlt: 'Preview of the {name} template',
    loading: 'Loading templates…',
    error: 'We could not load the templates just now.',
    retry: 'Try again',
    note: 'Colours, fonts and photography are yours — each template adapts to your brand rather than the other way round.',
    categories: {
      SHOP: 'Shops',
      RESTAURANT: 'Restaurants & cafés',
      TEACHER: 'Teachers & tutors',
      LAWYER: 'Professional services',
      CREATIVE: 'Creatives & portfolios',
    },
    tiers: {
      SIMPLE: 'Simple',
      CLASSIC: 'Classic',
      MODERN: 'Modern',
    },
  },

  aboutPage: {
    eyebrow: 'About bbloom',
    title: 'We help small businesses bloom',
    description:
      'bbloom started because too many good local businesses were invisible online while worse ones with bigger budgets got all the attention. We level that out.',
    storyTitle: 'A marketing partner that behaves like part of your team',
    story: [
      'Most agencies sell you a package and disappear behind a dashboard. We work the other way around: we learn your business, your margins and your capacity, then build campaigns that bring the kind of customers you actually want.',
      'We keep the toolkit deliberately small — Instagram and Facebook advertising, and websites that convert. Doing two things exceptionally well beats doing ten things adequately.',
      'Every client gets a direct line to the person running their account. No ticket queues, no account managers reading a script.',
    ],
    valuesEyebrow: 'What we believe',
    valuesTitle: 'Four things we will not compromise on',
    values: [
      {
        title: 'Small business first',
        body: 'We do not chase enterprise retainers. Everything we build is designed for owners who count every dollar.',
      },
      {
        title: 'Numbers over noise',
        body: 'Impressions do not pay wages. We report on leads, sales and cost per customer — nothing else.',
      },
      {
        title: 'No lock-in',
        body: 'Your ad accounts, your domain, your website. If you ever leave, you take everything with you.',
      },
      {
        title: 'Honest advice',
        body: 'If ads are not the right move for you yet, we will say so up front and tell you what is.',
      },
    ],
  },

  contactPage: {
    eyebrow: 'Contact',
    title: 'Get in touch',
    description:
      'Send us a message or give us a call and tell us what your business needs. We will get back to you.',
    detailsTitle: 'How to reach us',
    emailLabel: 'Email',
    phoneLabel: 'Phone',
    hoursLabel: 'Hours',
    hours: 'Monday - Friday, 10:00 - 19:00',
  },

  notFound: {
    eyebrow: '404',
    title: "This page hasn't bloomed yet",
    body: 'The page you are looking for moved or never existed. Let us get you back on track.',
    cta: 'Back to home',
  },

  footer: {
    blurb:
      'We help small businesses get more customers through social media advertising and websites that actually convert.',
    servicesTitle: 'Services',
    companyTitle: 'Company',
    contactTitle: 'Get in touch',
    about: 'About us',
    pricing: 'Pricing',
    templates: 'Templates',
    contact: 'Contact',
    privacy: 'Privacy',
    dataDeletion: 'Data deletion',
    rights: 'All rights reserved.',
    tagline: 'Grow your business, win more customers.',
  },

  services: [
    {
      slug: 'instagram-ads',
      title: 'Instagram Ads',
      tagline: 'Reach buyers where they scroll every day',
      description:
        'We create and run Instagram advertising that turns your business into real orders, bookings and visits.',
    },
    {
      slug: 'facebook-ads',
      title: 'Facebook Ads',
      tagline: 'More real enquiries for your business',
      description:
        'Your ads reach the right audience, so your business gets real customers.',
    },
    {
      slug: 'websites',
      title: 'Website Design & Build',
      tagline: 'Build a site that brings customers to your business',
      description:
        'A simple, fast website that gives customers the information they need and makes it easy to get in touch with you.',
    },
  ],

  steps: [
    {
      number: '01',
      title: 'Getting to know you',
      description:
        'We get to know your business and listen to what you need: what you want and what your goals are.',
    },
    {
      number: '02',
      title: 'Agreement & plan',
      description:
        'We prepare a plan of the work to be done and go through it with you in detail, including timelines and pricing.',
    },
    {
      number: '03',
      title: 'Ongoing communication',
      description: 'We review the results as needed and keep you informed.',
    },
    {
      number: '04',
      title: 'Handover',
      description:
        'At the end we hand over the final analysis. If we carry on working together, we agree new terms.',
    },
  ],

  faqs: [
    {
      question: 'How quickly will I see results?',
      answer:
        'How quickly results come depends on your business, your goals and the service you choose. The first results can appear quite soon, but steady growth takes time.',
    },
    {
      question: 'Will I need a big budget?',
      answer:
        'No, a big budget is not always necessary. The budget depends on your needs and what you want, and we pick a package that fits your business.',
    },
    {
      question: 'Are there long contracts?',
      answer:
        'Not necessarily. We agree the terms of working together up front and you can choose the period that suits you.',
    },
  ],

  templateCopy: {
    'shop-simple': {
      name: 'Simple shop',
      tagline: 'Clean, quick, straight to the point',
      description:
        'Your products in a clear grid, with prices and an enquiry form. Nothing to distract from what you sell — ideal for a small range you want online fast.',
    },
    'shop-classic': {
      name: 'Classic shop',
      tagline: 'Warm and trustworthy',
      description:
        'Categories, a story about your workshop, a gallery and customer reviews. Built for makers whose craft is half the reason people buy.',
    },
    'shop-modern': {
      name: 'Modern shop',
      tagline: 'Our most powerful template',
      description:
        'Search, category filters, sorting, a gallery, reviews and an FAQ — a full dark-mode experience with tasteful motion, designed to turn traffic from your ads into customers.',
    },
    'restaurant-simple': {
      name: 'Simple restaurant',
      tagline: 'Your menu, always up to date',
      description:
        'The menu, opening hours and directions on one clear page. Everything a hungry visitor checks on their phone before deciding where to eat.',
    },
    'restaurant-classic': {
      name: 'Classic restaurant',
      tagline: 'Traditional and welcoming',
      description:
        'A full menu with sections, your story, a gallery of the room and a table reservation form. Warm and familiar, the way a Georgian table should feel.',
    },
    'restaurant-modern': {
      name: 'Modern restaurant',
      tagline: 'A restaurant that looks the part',
      description:
        "Chef's picks, a menu with sticky section tabs and dietary tags, an events calendar, reviews and reservations — the full experience, on a dark, cinematic canvas.",
    },
    'teacher-simple': {
      name: 'Simple teacher',
      tagline: 'What you teach, and how to book you',
      description:
        'Your subjects, your experience and your rates on one clear page, ending in a contact form. Everything a parent checks before writing to you.',
    },
    'teacher-classic': {
      name: 'Classic teacher',
      tagline: 'Experience that speaks for itself',
      description:
        'A qualifications timeline, your teaching approach, lesson packages with prices and reviews from students. Built for tutors and coaches whose record is the reason people choose them.',
    },
    'teacher-modern': {
      name: 'Modern teacher',
      tagline: 'For tutors who fill their timetable online',
      description:
        'Qualification cards, a rate card with a recommended package, a gallery, student reviews and an FAQ — a confident, modern page designed to turn an ad click into a first lesson.',
    },
    'lawyer-simple': {
      name: 'Simple professional',
      tagline: 'Calm, clear and credible',
      description:
        'Your practice areas, your credentials and your fees, stated plainly. For lawyers, accountants, consultants and therapists who want to be found and trusted quickly.',
    },
    'lawyer-classic': {
      name: 'Classic professional',
      tagline: 'Authority without the noise',
      description:
        'Qualifications and experience in a full timeline, services explained at length, a fee schedule and client testimonials. Measured and traditional, the way professional advice should read.',
    },
    'lawyer-modern': {
      name: 'Modern professional',
      tagline: 'Our most polished professional page',
      description:
        'Credential cards, service packages with clear fees, testimonials, an FAQ and a consultation form — a refined dark-mode practice page for consultants who compete on reputation.',
    },
    'creative-simple': {
      name: 'Simple portfolio',
      tagline: 'Your work, nothing in the way',
      description:
        'A gallery, a short introduction and your rates. The quickest way to put a body of work online where a client can actually see it.',
    },
    'creative-classic': {
      name: 'Classic portfolio',
      tagline: 'For work worth lingering over',
      description:
        'A large gallery, the story behind your practice, your background and shoot packages with prices. Made for photographers and designers who sell on craft.',
    },
    'creative-modern': {
      name: 'Modern portfolio',
      tagline: 'A portfolio that feels commissioned',
      description:
        'A cinematic masonry gallery, package pricing with a highlighted option, client reviews and an enquiry form — dark, spacious and deliberately striking.',
    },
  },
  legal,
}
