import { Physics } from '@react-three/rapier';
import { PlayerController } from './player/PlayerController.tsx';
import { Ground } from './world/Ground.tsx';
import { WorldDecor } from './world/WorldDecor.tsx';

interface PhysicsWorldProps {
	mouseSensitivity: number;
}

export function PhysicsWorld(props: PhysicsWorldProps) {
	return (
		<Physics gravity={[0, -20, 0]}>
			<Ground />
			<WorldDecor />
			<PlayerController mouseSensitivity={props.mouseSensitivity} />
		</Physics>
	);
}
