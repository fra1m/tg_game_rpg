import { CylinderCollider, RigidBody } from '@react-three/rapier';
import { sampleTerrainHeight } from '../terrain.ts';

interface TreeInstance {
	x: number;
	z: number;
	scale: number;
}

interface LeafPalette {
	dark: string;
	mid: string;
	light: string;
}

const LEAF_PALETTES: LeafPalette[] = [
	{ dark: '#2c6840', mid: '#3f8254', light: '#5aa76f' },
	{ dark: '#255d34', mid: '#3a7a47', light: '#4f965d' },
	{ dark: '#2e5f48', mid: '#3f7d60', light: '#5b9d79' },
	{ dark: '#36653b', mid: '#4a8452', light: '#66a968' },
];

const TRUNK_COLORS = ['#6a4633', '#734a35', '#7a5139', '#5f3d2d'];

function seededNoise(x: number, z: number): number {
	const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
	return value - Math.floor(value);
}

function generateForestTrees(): TreeInstance[] {
	const trees: TreeInstance[] = [];

	for (let gx = -92; gx <= 92; gx += 8) {
		for (let gz = -92; gz <= 92; gz += 8) {
			const density = seededNoise(gx, gz);
			if (density < 0.7) {
				continue;
			}

			// Keep central and village areas more open.
			const nearSpawn = Math.hypot(gx, gz) < 26;
			const nearVillage = gx > 8 && gx < 48 && gz > -34 && gz < 12;
			if (nearSpawn || nearVillage) {
				continue;
			}

			const offsetX = (seededNoise(gx + 19, gz - 7) - 0.5) * 3.2;
			const offsetZ = (seededNoise(gx - 23, gz + 13) - 0.5) * 3.2;
			const scale = 0.78 + seededNoise(gx + 3, gz + 5) * 0.95;
			trees.push({
				x: gx + offsetX,
				z: gz + offsetZ,
				scale,
			});
		}
	}

	return trees;
}

const FOREST_TREES = generateForestTrees();

export function Forest() {
	return (
		<group>
			{FOREST_TREES.map((tree, index) => {
				const variantSeed = seededNoise(
					tree.x * 0.57 + index * 0.23,
					tree.z * 0.57 - index * 0.19,
				);
				const branchSeed = seededNoise(tree.x - 44.2, tree.z + 81.6);
				const palette = LEAF_PALETTES[Math.floor(variantSeed * LEAF_PALETTES.length)];
				const trunkColor =
					TRUNK_COLORS[Math.floor(branchSeed * TRUNK_COLORS.length)];

				const trunkHeight = 2.5 * tree.scale + variantSeed * 0.8;
				const trunkRadius = 0.18 * tree.scale + variantSeed * 0.06;
				const baseFlareHeight = trunkRadius * 0.85;
				const canopyRadius = 1.35 * tree.scale + variantSeed * 0.44;
				const canopyBaseY = trunkHeight + canopyRadius * 0.22;
				const trunkLeanX = (seededNoise(tree.x + 30, tree.z - 17) - 0.5) * 0.13;
				const trunkLeanZ = (seededNoise(tree.x - 51, tree.z + 42) - 0.5) * 0.13;
				const yRotation = seededNoise(tree.x + 72.5, tree.z - 15.5) * Math.PI * 2;
				const groundY = sampleTerrainHeight(tree.x, tree.z);
				const branchHeight = trunkHeight * (0.52 + branchSeed * 0.12);
				const branchLength = trunkHeight * (0.5 + variantSeed * 0.12);

				return (
					<RigidBody
						key={`forest-tree-${index}`}
						type='fixed'
						colliders={false}
						position={[tree.x, groundY, tree.z]}
						rotation={[0, yRotation, 0]}
					>
						<group rotation={[trunkLeanX, 0, trunkLeanZ]}>
							<mesh position={[0, trunkHeight * 0.5, 0]} castShadow receiveShadow>
								<cylinderGeometry
									args={[trunkRadius * 0.7, trunkRadius * 1.12, trunkHeight, 14]}
								/>
								<meshStandardMaterial color={trunkColor} roughness={0.86} />
							</mesh>

							<mesh position={[0, baseFlareHeight * 0.45, 0]} castShadow receiveShadow>
								<cylinderGeometry
									args={[trunkRadius * 1.12, trunkRadius * 1.5, baseFlareHeight, 12]}
								/>
								<meshStandardMaterial color={trunkColor} roughness={0.9} />
							</mesh>

							<mesh
								position={[trunkRadius * 0.45, branchHeight, trunkRadius * 0.08]}
								rotation={[0.68, 0, -0.85]}
								castShadow
								receiveShadow
							>
								<cylinderGeometry
									args={[trunkRadius * 0.2, trunkRadius * 0.28, branchLength, 8]}
								/>
								<meshStandardMaterial color={trunkColor} roughness={0.85} />
							</mesh>

							<mesh
								position={[-trunkRadius * 0.42, branchHeight * 1.03, trunkRadius * 0.04]}
								rotation={[0.58, 0, 0.92]}
								castShadow
								receiveShadow
							>
								<cylinderGeometry
									args={[trunkRadius * 0.18, trunkRadius * 0.24, branchLength * 0.84, 8]}
								/>
								<meshStandardMaterial color={trunkColor} roughness={0.85} />
							</mesh>

							<mesh position={[0, canopyBaseY, 0]} castShadow receiveShadow>
								<icosahedronGeometry args={[canopyRadius, 1]} />
								<meshStandardMaterial color={palette.dark} roughness={0.62} />
							</mesh>

							<mesh
								position={[canopyRadius * 0.5, canopyBaseY + canopyRadius * 0.28, canopyRadius * 0.16]}
								castShadow
								receiveShadow
							>
								<icosahedronGeometry args={[canopyRadius * 0.82, 1]} />
								<meshStandardMaterial color={palette.mid} roughness={0.6} />
							</mesh>

							<mesh
								position={[-canopyRadius * 0.44, canopyBaseY + canopyRadius * 0.24, -canopyRadius * 0.2]}
								castShadow
								receiveShadow
							>
								<icosahedronGeometry args={[canopyRadius * 0.78, 1]} />
								<meshStandardMaterial color={palette.mid} roughness={0.59} />
							</mesh>

							<mesh
								position={[0, canopyBaseY + canopyRadius * 0.74, 0]}
								castShadow
								receiveShadow
							>
								<icosahedronGeometry args={[canopyRadius * 0.62, 1]} />
								<meshStandardMaterial color={palette.light} roughness={0.57} />
							</mesh>
						</group>

						<CylinderCollider
							args={[trunkHeight * 0.5, trunkRadius + 0.12]}
							position={[0, trunkHeight * 0.5, 0]}
						/>
					</RigidBody>
				);
			})}
		</group>
	);
}
