import { useEffect, useMemo } from 'react';
import { CuboidCollider, RigidBody, TrimeshCollider } from '@react-three/rapier';
import { createTerrainGeometry, TERRAIN_HALF_SIZE, WORLD_WALL_HEIGHT, WORLD_WALL_THICKNESS } from './terrain.ts';

export function Ground() {
	const terrainGeometry = useMemo(() => createTerrainGeometry(), []);
	const terrainColliderArgs = useMemo<[Float32Array, Uint32Array]>(() => {
		const positions = terrainGeometry.attributes.position.array as ArrayLike<number>;
		const indices = terrainGeometry.index?.array as ArrayLike<number> | undefined;
		if (!indices) {
			throw new Error('Terrain geometry index is missing.');
		}

		return [new Float32Array(positions), new Uint32Array(indices)];
	}, [terrainGeometry]);

	useEffect(() => {
		return () => {
			terrainGeometry.dispose();
		};
	}, [terrainGeometry]);

	return (
		<>
			<RigidBody type='fixed' colliders={false}>
				<mesh geometry={terrainGeometry} receiveShadow>
					<meshStandardMaterial color='#6f9c5d' roughness={0.98} metalness={0.02} />
				</mesh>
				<TrimeshCollider args={terrainColliderArgs} friction={1.1} />
			</RigidBody>

			<RigidBody type='fixed' colliders={false}>
				<CuboidCollider
					args={[WORLD_WALL_THICKNESS, WORLD_WALL_HEIGHT, TERRAIN_HALF_SIZE]}
					position={[TERRAIN_HALF_SIZE + WORLD_WALL_THICKNESS, WORLD_WALL_HEIGHT, 0]}
				/>
				<CuboidCollider
					args={[WORLD_WALL_THICKNESS, WORLD_WALL_HEIGHT, TERRAIN_HALF_SIZE]}
					position={[-(TERRAIN_HALF_SIZE + WORLD_WALL_THICKNESS), WORLD_WALL_HEIGHT, 0]}
				/>
				<CuboidCollider
					args={[TERRAIN_HALF_SIZE, WORLD_WALL_HEIGHT, WORLD_WALL_THICKNESS]}
					position={[0, WORLD_WALL_HEIGHT, TERRAIN_HALF_SIZE + WORLD_WALL_THICKNESS]}
				/>
				<CuboidCollider
					args={[TERRAIN_HALF_SIZE, WORLD_WALL_HEIGHT, WORLD_WALL_THICKNESS]}
					position={[0, WORLD_WALL_HEIGHT, -(TERRAIN_HALF_SIZE + WORLD_WALL_THICKNESS)]}
				/>
			</RigidBody>
		</>
	);
}
