const SUPPORTED_EXTENSIONS = ['.mp3', '.wav', '.m4a', '.ogg', '.flac'] as const;

export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number];

export function extractExtension(filePath: string): string {
  const dotIndex = filePath.lastIndexOf('.');
  if (dotIndex < 0) return '';
  return filePath.slice(dotIndex).toLowerCase();
}

export function isSupportedExtension(extension: string): extension is SupportedExtension {
  return (SUPPORTED_EXTENSIONS as readonly string[]).includes(extension.toLowerCase());
}

export function supportedExtensionList(): readonly string[] {
  return SUPPORTED_EXTENSIONS;
}