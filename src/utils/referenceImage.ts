/**
 * Carga una foto o boceto como capa de referencia. El archivo se mantiene como
 * blob URL: es rápido, no se serializa y se libera al cambiar de imagen.
 */
export async function readReferenceImage(file: File): Promise<{
  src: string;
  name: string;
  naturalWidth: number;
  naturalHeight: number;
}> {
  if (!file.type.startsWith('image/')) {
    throw new Error('El archivo debe ser una imagen (foto o boceto)');
  }

  const src = URL.createObjectURL(file);
  const image = new Image();
  image.decoding = 'async';

  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('No se pudo leer la imagen'));
      image.src = src;
    });
    return {
      src,
      name: file.name,
      naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight,
    };
  } catch (error) {
    URL.revokeObjectURL(src);
    throw error;
  }
}

/** Escala base para que la referencia quepa en la zona de la vista elegida. */
export function referenceFitScale(
  naturalWidth: number,
  naturalHeight: number,
  regionWidth: number,
  regionHeight: number,
): number {
  if (!naturalWidth || !naturalHeight) return 1;
  return Math.min(regionWidth / naturalWidth, regionHeight / naturalHeight);
}
