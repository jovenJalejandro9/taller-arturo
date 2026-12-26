export type AssetKind = 'sprite' | 'background' | 'ui' | 'model3d' | 'audio' | 'other';

export interface AssetManifestEntry {
  id: string;
  kind: AssetKind;
  path: string;
  sizeBytes: number;
}

export interface AssetManifest {
  generatedAt: string;
  game: string;
  assets: AssetManifestEntry[];
}

export async function loadAssetManifest(url = './assets/asset-manifest.json'): Promise<AssetManifest> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load asset manifest from ${url} (${response.status})`);
  }
  return (await response.json()) as AssetManifest;
}

export function getAssetPath(manifest: AssetManifest, id: string): string {
  const entry = manifest.assets.find((asset) => asset.id === id);
  if (!entry) {
    throw new Error(`Asset "${id}" not found in manifest for "${manifest.game}"`);
  }
  return entry.path;
}
