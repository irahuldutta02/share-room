/**
 * Converts a file object to a base64 Data URL string.
 * @param {File} file 
 * @returns {Promise<string>}
 */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
}

/**
 * Converts a base64 Data URL or raw base64 string back to a Blob object.
 * @param {string} base64Data 
 * @param {string} mimeType 
 * @returns {Blob}
 */
export function base64ToBlob(base64Data, mimeType = '') {
  // Strip standard "data:image/png;base64," prefix if it exists
  const base64Parts = base64Data.split(',');
  const rawBase64 = base64Parts.length > 1 ? base64Parts[1] : base64Parts[0];
  
  const byteCharacters = atob(rawBase64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: mimeType });
}

/**
 * Initiates a browser download of a file using base64 data.
 * @param {string} base64Data 
 * @param {string} filename 
 * @param {string} mimeType 
 */
export function downloadFile(base64Data, filename, mimeType = '') {
  try {
    const blob = base64ToBlob(base64Data, mimeType);
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error downloading file', error);
  }
}
