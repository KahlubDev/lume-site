import type { ImageMetadata } from 'astro';
import albums from '../assets/screens/albums.png';
import nowPlaying from '../assets/screens/now-playing.png';
import songs from '../assets/screens/songs.png';

/**
 * Real Lume screenshots (1280×720, from docs/images in the app repo).
 *
 * Still needed from the maintainers, same 1280×720 size, real app only:
 * - `video-player.png`: the video player with a film playing and controls showing.
 * - `video-panel.png`: the video player with the settings panel open on Subtitles.
 * Add them to src/assets/screens/ and import them below; every place that uses
 * them shows a marked empty frame until then.
 */
export const screens: {
  songs: ImageMetadata;
  albums: ImageMetadata;
  nowPlaying: ImageMetadata;
  videoPlayer: ImageMetadata | undefined;
  videoPanel: ImageMetadata | undefined;
} = {
  songs,
  albums,
  nowPlaying,
  videoPlayer: undefined,
  videoPanel: undefined,
};
