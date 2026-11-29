import type { ImageElement, InputSources } from '../../../interfaces/final-object.interface';

/**
 * The automatic folder tag of a video: the name of the folder the video lies in directly, in lower case.
 * Folders above and below it don't count -- `C:\4TB\P25\video.mp4` is `p25`, not `4tb`.
 * A video right in a source folder gets the name of that folder (`Y:\Sweety Lena\video.mp4` is `sweety lena`),
 * one right in a drive root (`D:\video.mp4`) gets none.
 * @param video
 * @param inputDirs  the source folders of the hub, to name the folder of a video that lies right in one
 */
export function folderTagOf(video: ImageElement, inputDirs: InputSources): string {
  const segments: string[] = (video.partialPath || '').split('/').filter(Boolean);

  if (segments.length) {
    return segments[segments.length - 1].toLowerCase();
  }

  const source = inputDirs && inputDirs[video.inputSource];
  const sourceSegments: string[] = (source ? source.path : '').split(/[\\/]/).filter(Boolean);
  const last: string = sourceSegments[sourceSegments.length - 1] || '';

  if (/^[a-z]:$/i.test(last)) {
    return ''; // a drive root has no folder name
  }

  return last.toLowerCase();
}
