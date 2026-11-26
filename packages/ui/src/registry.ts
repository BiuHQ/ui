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
  biuRegistry.items.map((item) => [item.name, item.tier ?? 'free']),
);

export function getItemTier(name: string): BiuRegistryTier {
  return tierByName.get(name) ?? 'free';
}

export function isProItem(name: string): boolean {
  return getItemTier(name) === 'pro';
}

export function isFreeItem(name: string): boolean {
  return getItemTier(name) === 'free';
}
