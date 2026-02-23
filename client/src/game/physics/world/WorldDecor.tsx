import { BallCollider, RigidBody } from '@react-three/rapier';
import { Forest } from './components/Forest.tsx';
import { Village } from './components/Village.tsx';
import { sampleTerrainHeight } from './terrain.ts';

const rockPositions: Array<[number, number]> = [
	[-6, 3],
	[2, 9],
	[-15, -11],
	[44, -30],
	[58, -13],
	[-56, 38],
	[-63, -48],
	[71, 44],
	[-34, 68],
	[19, 63],
];

export function WorldDecor() {
	return (
		<group>
			<Village />
			<Forest />

			{rockPositions.map(([x, z]) => {
				const groundY = sampleTerrainHeight(x, z);
				return (
					<RigidBody
						key={`rock-${x}-${z}`}
						type='fixed'
						colliders={false}
						position={[x, groundY + 0.4, z]}
					>
						<mesh castShadow>
							<dodecahedronGeometry args={[1.4, 0]} />
							<meshStandardMaterial color='#7a8288' />
						</mesh>
						<BallCollider args={[1.2]} />
					</RigidBody>
				);
			})}
		</group>
	);
}
