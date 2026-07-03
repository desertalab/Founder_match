// Default seed pricing. Written to Mongo on first call to /api/pricing.
// Fully editable at runtime by Super Admin — no code changes needed.
export const DEFAULT_PRICING = [
  { categoryId: 'founder-tech',     name: 'Founder Pass — Looking for Technical Co-founder', tier: 'Highest',    price: 2999, currency: 'INR', icon: 'Rocket',        popular: true,  active: true, order: 1 },
  { categoryId: 'founder-biz',      name: 'Founder Pass — Looking for Business/Product Co-founder', tier: 'High', price: 2499, currency: 'INR', icon: 'TrendingUp',    active: true, order: 2 },
  { categoryId: 'tech-cofounder',   name: 'Technical Co-founder Pass',                          tier: 'Low',        price: 999,  currency: 'INR', icon: 'Code2',         active: true, order: 3 },
  { categoryId: 'design-cofounder', name: 'Product & Design Co-founder Pass',                    tier: 'Low',        price: 999,  currency: 'INR', icon: 'Palette',       active: true, order: 4 },
  { categoryId: 'student',          name: 'Student Founder Pass',                                tier: 'Discounted', price: 499,  currency: 'INR', icon: 'GraduationCap', active: true, order: 5 },
  { categoryId: 'community',        name: 'Community Pass',                                      tier: 'Entry',      price: 299,  currency: 'INR', icon: 'HeartHandshake',active: true, order: 6 },
  { categoryId: 'investor',         name: 'Investor Pass',                                       tier: 'Invite Only',price: 0,    currency: 'INR', icon: 'Wallet',        active: true, inviteOnly: true, order: 7 },
  { categoryId: 'sponsor',          name: 'Sponsor Packages',                                    tier: 'Custom',     price: 0,    currency: 'INR', icon: 'Trophy',        active: true, custom: true, order: 8 },
];

export const DEFAULT_GLOBAL_CONFIG = {
  gstPercent: 18,
  earlyBirdEnabled: false,
  earlyBirdEndsAt: null,
  earlyBirdDiscountPercent: 15,
  studentDiscountPercent: 20,
  currency: 'INR',
};

export const CATEGORY_DESC = {
  'founder-tech': 'For domain founders seeking a CTO / founding engineer.',
  'founder-biz': 'For technical founders seeking a CEO / growth partner.',
  'tech-cofounder': "Engineers open to joining ambitious 0→1 teams.",
  'design-cofounder': 'Product-minded designers ready to shape a brand from scratch.',
  'student': 'Verified student builders with a working prototype.',
  'community': 'Curious operators, angels-in-training, ecosystem folks.',
  'investor': 'Angels, syndicate leads, and micro-VCs. Screened admission.',
  'sponsor': "Put your brand in front of India's next Series-A cohort.",
};
