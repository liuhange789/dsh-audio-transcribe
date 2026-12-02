const SUPPORTED_EXTENSIONS = ['.mp3', '.wav', '.m4a', '.ogg', '.flac'];
export function extractExtension(filePath) {
    const dotIndex = filePath.lastIndexOf('.');
    if (dotIndex < 0)
        return '';
    return filePath.slice(dotIndex).toLowerCase();
}
export function isSupportedExtension(extension) {
    return SUPPORTED_EXTENSIONS.includes(extension.toLowerCase());
}
export function supportedExtensionList() {
    return SUPPORTED_EXTENSIONS;
}
