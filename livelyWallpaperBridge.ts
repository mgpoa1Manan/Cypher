/**
 * @file livelyWallpaperBridge.ts
 * @description Bridges Cypher with Windows Lively Wallpaper (CEF/WebView2 runtime).
 * 
 * Implements Lively Wallpaper standard callbacks:
 * - window.livelyPropertyListener(name, val): Settings customized in Lively Wallpaper UI
 * - window.livelyCurrentTrack(trackJson): Media playback telemetry (Spotify / Windows Media)
 * - window.livelyAudioListener(audioArray): Audio visualizer FFT spectrum
 * - URL parameter detection: ?wallpaper=true, ?lively=true, ?hideInput=true
 */

export interface LivelyTrackInfo {
  title: string;
  artist: string;
  albumTitle?: string;
  albumArtist?: string;
  thumbnail?: string;
}

export interface LivelyBridgeCallbacks {
  onPropertyChange?: (name: string, val: any) => void;
  onTrackChange?: (track: LivelyTrackInfo | null) => void;
  onAudioSpectrum?: (audioLevels: number[]) => void;
}

declare global {
  interface Window {
    livelyPropertyListener?: (name: string, val: any) => void;
    livelyCurrentTrack?: (data: string) => void;
    livelyAudioListener?: (audioArray: number[]) => void;
  }
}

/**
 * Checks if the current page was launched as a Lively Wallpaper or with wallpaper parameters
 */
export function isWallpaperMode(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return (
    params.get('wallpaper') === 'true' ||
    params.get('wallpaper') === '1' ||
    params.get('lively') === 'true' ||
    params.get('lively') === '1' ||
    params.get('mode') === 'wallpaper' ||
    params.get('hideInput') === 'true' ||
    params.get('hideInput') === '1'
  );
}

/**
 * Initializes the Lively Wallpaper window bridge
 */
export function initLivelyBridge(callbacks: LivelyBridgeCallbacks): () => void {
  if (typeof window === 'undefined') return () => {};

  window.livelyPropertyListener = (name: string, val: any) => {
    callbacks.onPropertyChange?.(name, val);
  };

  window.livelyCurrentTrack = (data: string) => {
    try {
      if (!data) {
        callbacks.onTrackChange?.(null);
        return;
      }
      const parsed = JSON.parse(data);
      const track: LivelyTrackInfo = {
        title: parsed.Title || parsed.title || 'Unknown Track',
        artist: parsed.Artist || parsed.artist || 'Unknown Artist',
        albumTitle: parsed.AlbumTitle || parsed.albumTitle,
        albumArtist: parsed.AlbumArtist || parsed.albumArtist,
        thumbnail: parsed.Thumbnail || parsed.thumbnail,
      };
      callbacks.onTrackChange?.(track);
    } catch {
      // Ignore unparseable track payloads
    }
  };

  window.livelyAudioListener = (audioArray: number[]) => {
    if (Array.isArray(audioArray) && audioArray.length > 0) {
      callbacks.onAudioSpectrum?.(audioArray);
    }
  };

  return () => {
    window.livelyPropertyListener = undefined;
    window.livelyCurrentTrack = undefined;
    window.livelyAudioListener = undefined;
  };
}

/**
 * Generates the clean Lively Wallpaper URL for users to paste into Lively
 */
export function getLivelyWallpaperUrl(): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.searchParams.set('wallpaper', 'true');
  return url.toString();
}
