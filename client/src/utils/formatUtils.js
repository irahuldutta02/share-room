import {
  Folder,
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  FileCode,
  FileSpreadsheet,
  FileUp,
  File
} from 'lucide-react';

/**
 * Formats bytes to readable size string.
 */
export function formatBytes(bytes, decimals = 2) {
  if (bytes === 0 || bytes === undefined || bytes === null) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * Formats an ISO date string to a human-readable format.
 */
export function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

/**
 * Maps a mime type or filename extension to a Lucide icon component.
 * @param {string} type - 'file' | 'folder'
 * @param {string} mimeType 
 * @param {string} name 
 */
export function getFileIcon(type, mimeType = '', name = '') {
  if (type === 'folder') {
    return Folder;
  }

  const extension = name.split('.').pop()?.toLowerCase() || '';

  if (mimeType.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(extension)) {
    return FileImage;
  }
  if (mimeType.startsWith('video/') || ['mp4', 'mkv', 'avi', 'mov'].includes(extension)) {
    return FileVideo;
  }
  if (mimeType.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'flac'].includes(extension)) {
    return FileAudio;
  }
  if (
    mimeType.includes('javascript') ||
    mimeType.includes('json') ||
    mimeType.includes('html') ||
    mimeType.includes('css') ||
    ['js', 'jsx', 'ts', 'tsx', 'json', 'html', 'css', 'py', 'go', 'sh', 'md', 'yml', 'yaml'].includes(extension)
  ) {
    return FileCode;
  }
  if (
    mimeType.includes('excel') ||
    mimeType.includes('spreadsheet') ||
    mimeType.includes('csv') ||
    ['csv', 'xlsx', 'xls'].includes(extension)
  ) {
    return FileSpreadsheet;
  }
  if (mimeType.includes('pdf') || ['pdf'].includes(extension)) {
    return FileText;
  }

  return File;
}

/**
 * Checks if a file name or mimeType corresponds to a text-based code file.
 */
export function isCodeFile(name = '', mimeType = '') {
  const extension = name.split('.').pop()?.toLowerCase() || '';
  const codeExtensions = [
    'txt', 'js', 'jsx', 'ts', 'tsx', 'html', 'css', 'json', 
    'py', 'go', 'sh', 'md', 'yml', 'yaml', 'c', 'cpp', 
    'h', 'java', 'rs', 'php', 'sql', 'xml', 'conf', 'ini'
  ];
  return (
    mimeType.startsWith('text/') || 
    mimeType === 'application/json' || 
    mimeType === 'application/javascript' || 
    codeExtensions.includes(extension)
  );
}
