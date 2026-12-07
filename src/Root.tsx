import {Composition} from 'remotion';
import generated from './reels.generated.json';
import {Reel} from './Reel';
import type {ReelData} from './types';

const data = generated as unknown as {reels: Record<string, ReelData>};

// One composition per built reel (scripts/build.mjs writes reels.generated.json).
export const RemotionRoot: React.FC = () => (
	<>
		{Object.values(data.reels).map((reel) => (
			<Composition key={reel.id} id={reel.id} component={Reel} defaultProps={{reel}} fps={reel.fps} width={reel.width} height={reel.height} durationInFrames={Math.max(1, reel.durationInFrames)} />
		))}
	</>
);
