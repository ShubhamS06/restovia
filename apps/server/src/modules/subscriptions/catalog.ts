export const planCatalog = [
  { key: 'solo-lite', name: 'Solo Lite', description: 'A focused start for one outlet.', monthlyPricePaise: 49900, annualPricePaise: 499000, limits: { branches: 1, staff: 5, tables: 20 }, features: ['pos', 'billing', 'tables', 'basic-reports'] },
  { key: 'starter', name: 'Starter', description: 'Core restaurant operations.', monthlyPricePaise: 89900, annualPricePaise: 899000, limits: { branches: 1, staff: 15, tables: 60 }, features: ['pos', 'billing', 'tables', 'basic-reports', 'menu'] },
  { key: 'growth', name: 'Growth', description: 'More room for a growing team.', monthlyPricePaise: 149900, annualPricePaise: 1499000, limits: { branches: 3, staff: 50, tables: 200 }, features: ['pos', 'billing', 'tables', 'reports', 'menu', 'inventory', 'loyalty'] },
  { key: 'pro-chain', name: 'Pro / Chain', description: 'Multi-outlet management foundations.', monthlyPricePaise: 0, annualPricePaise: 0, limits: { branches: 50, staff: 500, tables: 2000 }, features: ['pos', 'billing', 'tables', 'reports', 'menu', 'inventory', 'loyalty', 'multi-branch', 'priority-support'] },
] as const;
