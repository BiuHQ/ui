import registryData from '../registry.json';

export type BiuRegistryTier = 'free' | 'pro';

export type BiuRegistryFile = {
  path: string;
  target: string;
};

export type BiuRegistryItem = {
  name: string;
  tier: BiuRegistryTier;
  type: string;
  baseUi: boolean;
  registryDependencies?: string[];
  files: BiuRegistryFile[];
};

export const biuRegistry = registryData as {
  name: string;
  baseUiDependency: string;
  items: BiuRegistryItem[];
};

const tierByName = new Map<string, BiuRegistryTier>(
  biuRegistry.items.map((item) => [item.name, item.tier]),
);

export function getItemTier(name: string): BiuRegistryTier | undefined {
  const tier = tierByName.get(name);
  return tier === 'free' || tier === 'pro' ? tier : undefined;
}

export function isProItem(name: string): boolean {
  return getItemTier(name) === 'pro';
}

export function isFreeItem(name: string): boolean {
  return getItemTier(name) === 'free';
}
