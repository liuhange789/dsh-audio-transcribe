declare const SUPPORTED_EXTENSIONS: readonly [".mp3", ".wav", ".m4a", ".ogg", ".flac"];
export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number];
export declare function extractExtension(filePath: string): string;
export declare function isSupportedExtension(extension: string): extension is SupportedExtension;
export declare function supportedExtensionList(): readonly string[];
export {};
