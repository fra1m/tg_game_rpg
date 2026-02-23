import { Sky } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { PhysicsWorld } from '../physics/PhysicsWorld.tsx';

interface WorldSceneProps {
	mouseSensitivity: number;
}

export function WorldScene(props: WorldSceneProps) {
	return (
		<Canvas
			className='world-canvas'
			shadows
			dpr={[1, 1.5]}
			camera={{ position: [0, 6, 10], fov: 55, near: 0.1, far: 250 }}
		>
			<color attach='background' args={['#8fbcff']} />
			<fog attach='fog' args={['#8fbcff', 35, 140]} />
			<hemisphereLight intensity={0.4} groundColor='#6f4f37' />
			<directionalLight
				castShadow
				intensity={1.1}
				position={[18, 28, 12]}
				shadow-mapSize-width={2048}
				shadow-mapSize-height={2048}
				shadow-camera-near={1}
				shadow-camera-far={120}
				shadow-camera-left={-45}
				shadow-camera-right={45}
				shadow-camera-top={45}
				shadow-camera-bottom={-45}
			/>
			<Sky distance={450000} sunPosition={[50, 35, 20]} />
			<PhysicsWorld mouseSensitivity={props.mouseSensitivity} />
		</Canvas>
	);
}
