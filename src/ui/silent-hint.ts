/** iPadOS reports itself as a Mac, but has a touch screen. */
export const isIOS = (userAgent: string, touchPoints: number): boolean =>
  /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1);
