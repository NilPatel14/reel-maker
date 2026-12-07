// Shapes of src/reels.generated.json (written by scripts/build.mjs).
import type {Look} from './ui';

export type Brand = {
	name: string;
	handle?: string;
	series?: string;
	day?: number | string | null;
	logo?: string | null;
	accent?: string;
	accent2?: string;
	theme?: 'light' | 'dark';
	header?: string | null; // overrides the header pill text
	background?: string | null; // optional background image (public path)
	sfx?: boolean;
};

export type Word = {text: string; hl: boolean; at: number}; // at = absolute frame the word is spoken
export type Chunk = {from: number; to: number; words: Word[]};

export type SceneData = {
	index: number;
	type: string;
	show: Record<string, any>;
	from: number; // absolute start frame
	duration: number;
	audio: string | null; // public path
	audioFrom: number; // relative frame where speech starts
	speechEnd: number; // relative frame where speech ends
	cues: Record<string, number>; // {n} markers -> relative frame
};

export type ReelData = {
	id: string;
	title: string;
	fps: number;
	width: number;
	height: number;
	durationInFrames: number;
	format: 'reel' | 'square' | 'landscape';
	look: Look;
	brand: Brand;
	scenes: SceneData[];
	chunks: Chunk[];
	music: {src: string; volume: number} | null;
};

/** What every scene component receives. */
export type SceneProps = {
	show: Record<string, any>;
	scene: SceneData;
	brand: Brand;
	/** Frame (relative to the scene) of cue n, or `frac` of the spoken part when the script has no {n}. */
	cue: (n: number, frac: number) => number;
};
