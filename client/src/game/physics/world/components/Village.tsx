import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import { sampleTerrainHeight } from '../terrain.ts';

type HouseStyle = 'cottage' | 'timber' | 'stone';

interface House {
	x: number;
	z: number;
	yRotation: number;
	width: number;
	height: number;
	depth: number;
	roofHeight: number;
	style: HouseStyle;
}

interface GabledRoofProps {
	width: number;
	depth: number;
	baseY: number;
	roofHeight: number;
	color: string;
	ridgeColor: string;
	overhang?: number;
}

const HOUSES: House[] = [
	{
		x: 16,
		z: -20,
		yRotation: 0.1,
		width: 4.6,
		height: 2.7,
		depth: 3.5,
		roofHeight: 1.9,
		style: 'timber',
	},
	{
		x: 26,
		z: -18,
		yRotation: -0.2,
		width: 4.1,
		height: 2.4,
		depth: 3.3,
		roofHeight: 1.7,
		style: 'cottage',
	},
	{
		x: 35,
		z: -11,
		yRotation: 0.18,
		width: 5.2,
		height: 2.95,
		depth: 3.9,
		roofHeight: 2.2,
		style: 'stone',
	},
	{
		x: 22,
		z: -6,
		yRotation: -0.1,
		width: 4.3,
		height: 2.5,
		depth: 3.4,
		roofHeight: 1.8,
		style: 'timber',
	},
	{
		x: 12,
		z: -8,
		yRotation: 0.22,
		width: 3.9,
		height: 2.35,
		depth: 3.1,
		roofHeight: 1.65,
		style: 'cottage',
	},
];

const TOWER_POSTS: Array<[number, number]> = Array.from({ length: 8 }, (_, index) => {
	const angle = (index / 8) * Math.PI * 2;
	return [Math.cos(angle), Math.sin(angle)];
});

const PALETTE = {
	plasterWalls: ['#d5c0a5', '#ccb293', '#dbc7ad'],
	stoneWalls: ['#8c857d', '#7e7770', '#958b82'],
	timber: ['#5e3e2e', '#6c4734', '#75513a'],
	tileRoof: ['#744430', '#6a3d2c', '#83503a'],
	slateRoof: ['#5f636b', '#545c63', '#6c747d'],
	foundation: ['#7e776f', '#8d857b', '#746d64'],
	windowGlow: ['#f3dcac', '#eed39f', '#f7e2b7'],
};

function seededNoise(x: number, z: number): number {
	const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
	return value - Math.floor(value);
}

function pickColor(colors: string[], seed: number): string {
	return colors[Math.min(colors.length - 1, Math.floor(seed * colors.length))];
}

const SURFACE_OFFSET = 0.14;

function GabledRoof(props: GabledRoofProps) {
	const overhang = props.overhang ?? 0.35;
	const halfSpan = props.depth * 0.5 + overhang;
	const slopeAngle = Math.atan2(props.roofHeight, halfSpan);
	const slopeLength = Math.sqrt(halfSpan * halfSpan + props.roofHeight * props.roofHeight) + 0.06;
	const roofWidth = props.width + overhang * 2;

	return (
		<group>
			<mesh
				position={[0, props.baseY + props.roofHeight * 0.5, -halfSpan * 0.5]}
				rotation={[-slopeAngle, 0, 0]}
				castShadow
				receiveShadow
			>
				<boxGeometry args={[roofWidth, 0.12, slopeLength]} />
				<meshStandardMaterial color={props.color} roughness={0.83} />
			</mesh>

			<mesh
				position={[0, props.baseY + props.roofHeight * 0.5, halfSpan * 0.5]}
				rotation={[slopeAngle, 0, 0]}
				castShadow
				receiveShadow
			>
				<boxGeometry args={[roofWidth, 0.12, slopeLength]} />
				<meshStandardMaterial color={props.color} roughness={0.83} />
			</mesh>

			<mesh position={[0, props.baseY + props.roofHeight + 0.05, 0]} castShadow receiveShadow>
				<boxGeometry args={[roofWidth * 0.95, 0.12, 0.16]} />
				<meshStandardMaterial color={props.ridgeColor} roughness={0.86} />
			</mesh>
		</group>
	);
}

interface VillageHouseProps {
	house: House;
	index: number;
}

function VillageHouse(props: VillageHouseProps) {
	const { house, index } = props;
	const groundY = sampleTerrainHeight(house.x, house.z);

	const styleSeed = seededNoise(house.x * 0.37 + index * 0.61, house.z * 0.42 - index * 0.53);
	const detailSeed = seededNoise(house.x - 23.8 + index * 1.91, house.z + 46.2 - index * 2.13);

	const foundationHeight = 0.28 + detailSeed * 0.22;
	const wallColor = pickColor(
		house.style === 'stone' ? PALETTE.stoneWalls : PALETTE.plasterWalls,
		styleSeed,
	);
	const roofColor = pickColor(
		house.style === 'stone' ? PALETTE.slateRoof : PALETTE.tileRoof,
		1 - detailSeed,
	);
	const timberColor = pickColor(PALETTE.timber, detailSeed);
	const stoneColor = pickColor(PALETTE.foundation, styleSeed);
	const windowColor = pickColor(PALETTE.windowGlow, detailSeed);

	const roofHeight = house.roofHeight * (0.9 + styleSeed * 0.25);
	const topOfWallsY = foundationHeight + house.height;
	const wallCenterY = foundationHeight + house.height * 0.5;
	const beamThickness = 0.13 + detailSeed * 0.05;
	const doorHeight = house.height * 0.68;
	const doorWidth = 0.82 + styleSeed * 0.2;
	const frontWindowY = foundationHeight + house.height * 0.62;
	const sideWindowY = foundationHeight + house.height * 0.58;

	return (
		<RigidBody
			type='fixed'
			colliders={false}
			position={[house.x, groundY, house.z]}
			rotation={[0, house.yRotation, 0]}
		>
			<mesh position={[0, foundationHeight * 0.5, 0]} castShadow receiveShadow>
				<boxGeometry args={[house.width * 1.08, foundationHeight, house.depth * 1.08]} />
				<meshStandardMaterial color={stoneColor} roughness={0.93} />
			</mesh>

			<mesh position={[0, wallCenterY, 0]} castShadow receiveShadow>
				<boxGeometry args={[house.width, house.height, house.depth]} />
				<meshStandardMaterial
					color={wallColor}
					roughness={0.76}
					polygonOffset
					polygonOffsetFactor={1}
					polygonOffsetUnits={1}
				/>
			</mesh>

			{house.style !== 'stone' && (
				<>
					{[
						{ id: 'left', x: -house.width * 0.5 - beamThickness * 0.5 - 0.02 },
						{ id: 'center', x: 0 },
						{ id: 'right', x: house.width * 0.5 + beamThickness * 0.5 + 0.02 },
					].map(beam => (
						<mesh
							key={`beam-v-${index}-${beam.id}`}
							position={[beam.x, wallCenterY, 0]}
							castShadow
							receiveShadow
						>
							<boxGeometry args={[beamThickness, house.height, house.depth + 0.03]} />
							<meshStandardMaterial color={timberColor} roughness={0.86} />
						</mesh>
					))}
						<mesh
							position={[0, foundationHeight + house.height * 0.68, house.depth * 0.5 + SURFACE_OFFSET]}
							castShadow
							receiveShadow
						>
							<boxGeometry args={[house.width + 0.04, beamThickness, 0.06]} />
							<meshStandardMaterial color={timberColor} roughness={0.86} />
						</mesh>
				</>
			)}

			<GabledRoof
				width={house.width}
				depth={house.depth}
				baseY={topOfWallsY}
				roofHeight={roofHeight}
				color={roofColor}
				ridgeColor={timberColor}
			/>

			<mesh
				position={[0, foundationHeight + doorHeight * 0.5, house.depth * 0.5 + SURFACE_OFFSET]}
				castShadow
				receiveShadow
			>
				<boxGeometry args={[doorWidth, doorHeight, 0.06]} />
				<meshStandardMaterial color='#4a2f24' roughness={0.83} />
			</mesh>
			<mesh position={[0, foundationHeight + 0.11, house.depth * 0.5 + 0.35]} castShadow receiveShadow>
				<boxGeometry args={[doorWidth * 1.15, 0.22, 0.56]} />
				<meshStandardMaterial color={stoneColor} roughness={0.93} />
			</mesh>

			{[-house.width * 0.28, house.width * 0.28].map(windowX => (
				<mesh
					key={`window-front-${index}-${windowX}`}
					position={[windowX, frontWindowY, house.depth * 0.5 + SURFACE_OFFSET]}
					castShadow
					receiveShadow
				>
					<boxGeometry args={[0.72, 0.7, 0.05]} />
					<meshStandardMaterial
						color={windowColor}
						emissive='#8a6228'
						emissiveIntensity={0.17 + detailSeed * 0.1}
						roughness={0.62}
					/>
				</mesh>
			))}

			{[-house.depth * 0.28, house.depth * 0.28].map(windowZ => (
				<mesh
					key={`window-side-${index}-${windowZ}`}
					position={[house.width * 0.5 + SURFACE_OFFSET, sideWindowY, windowZ]}
					castShadow
					receiveShadow
				>
					<boxGeometry args={[0.05, 0.58, 0.62]} />
					<meshStandardMaterial
						color={windowColor}
						emissive='#775321'
						emissiveIntensity={0.1 + styleSeed * 0.07}
						roughness={0.64}
					/>
				</mesh>
			))}

			<mesh
				position={[house.width * 0.22, topOfWallsY + roofHeight * 0.63, -house.depth * 0.15]}
				castShadow
				receiveShadow
			>
				<boxGeometry args={[0.34, 1.05, 0.34]} />
				<meshStandardMaterial color='#726c65' roughness={0.9} />
			</mesh>

			<CuboidCollider
				args={[house.width * 0.53, (house.height + foundationHeight) * 0.5, house.depth * 0.53]}
				position={[0, (house.height + foundationHeight) * 0.5, 0]}
			/>
		</RigidBody>
	);
}

function MainHall() {
	const groundY = sampleTerrainHeight(29, -24);
	const hallWidth = 9.4;
	const hallDepth = 7.4;
	const hallHeight = 4.5;
	const hallFoundation = 0.55;
	const hallTopY = hallFoundation + hallHeight;

	return (
		<RigidBody type='fixed' colliders={false} position={[29, groundY, -24]}>
			<mesh position={[0, hallFoundation * 0.5, 0]} castShadow receiveShadow>
				<boxGeometry args={[hallWidth * 1.1, hallFoundation, hallDepth * 1.12]} />
				<meshStandardMaterial color='#7b746b' roughness={0.94} />
			</mesh>

			<mesh position={[0, hallFoundation + hallHeight * 0.5, 0]} castShadow receiveShadow>
				<boxGeometry args={[hallWidth, hallHeight, hallDepth]} />
				<meshStandardMaterial
					color='#c9b294'
					roughness={0.73}
					polygonOffset
					polygonOffsetFactor={1}
					polygonOffsetUnits={1}
				/>
			</mesh>

			<mesh position={[0, 1.62, hallDepth * 0.57]} castShadow receiveShadow>
				<boxGeometry args={[3.9, 3.25, 2.25]} />
				<meshStandardMaterial color='#d2bd9f' roughness={0.72} />
			</mesh>

			<GabledRoof
				width={hallWidth}
				depth={hallDepth}
				baseY={hallTopY}
				roofHeight={3.2}
				color='#6a3f2e'
				ridgeColor='#4f3326'
				overhang={0.45}
			/>

			<GabledRoof
				width={3.9}
				depth={2.25}
				baseY={3.24}
				roofHeight={1.45}
				color='#724333'
				ridgeColor='#4f3326'
				overhang={0.28}
			/>

			{[-3.1, -1.05, 1.05, 3.1].map(columnX => (
				<mesh key={`hall-column-${columnX}`} position={[columnX, 1.6, hallDepth * 0.55]} castShadow receiveShadow>
					<cylinderGeometry args={[0.2, 0.24, 3.1, 10]} />
					<meshStandardMaterial color='#634533' roughness={0.85} />
				</mesh>
			))}

			<mesh position={[0, 1.85, hallDepth * 0.56 + 1.3]} castShadow receiveShadow>
				<boxGeometry args={[1.5, 2.85, 0.1]} />
				<meshStandardMaterial color='#482d22' roughness={0.84} />
			</mesh>

			{[-2.7, -0.9, 0.9, 2.7].map(windowX => (
				<mesh key={`hall-window-${windowX}`} position={[windowX, 3.1, hallDepth * 0.5 + 0.13]} castShadow receiveShadow>
					<boxGeometry args={[0.9, 1.08, 0.05]} />
					<meshStandardMaterial color='#efdaaa' emissive='#8e662b' emissiveIntensity={0.23} roughness={0.57} />
				</mesh>
			))}

			<mesh position={[2.35, hallTopY + 1.95, -1.45]} castShadow receiveShadow>
				<boxGeometry args={[0.66, 1.95, 0.66]} />
				<meshStandardMaterial color='#716a63' roughness={0.89} />
			</mesh>

			<CuboidCollider args={[hallWidth * 0.5, (hallHeight + hallFoundation) * 0.5, hallDepth * 0.5]} position={[0, (hallHeight + hallFoundation) * 0.5, 0]} />
			<CuboidCollider args={[1.95, 1.62, 1.12]} position={[0, 1.62, hallDepth * 0.57]} />
		</RigidBody>
	);
}

function WatchTower() {
	const groundY = sampleTerrainHeight(8, -24);

	return (
		<RigidBody type='fixed' colliders={false} position={[8, groundY, -24]}>
			<mesh position={[0, 0.34, 0]} castShadow receiveShadow>
				<boxGeometry args={[3.3, 0.68, 3.3]} />
				<meshStandardMaterial color='#736c63' roughness={0.93} />
			</mesh>

			<mesh position={[0, 2.2, 0]} castShadow receiveShadow>
				<cylinderGeometry args={[1.24, 1.36, 3.72, 10]} />
				<meshStandardMaterial color='#85796a' roughness={0.79} />
			</mesh>

			<mesh position={[0, 5.04, 0]} castShadow receiveShadow>
				<cylinderGeometry args={[1.06, 1.2, 1.95, 10]} />
				<meshStandardMaterial color='#8d7f6e' roughness={0.77} />
			</mesh>

			<mesh position={[0, 6.23, 0]} castShadow receiveShadow>
				<cylinderGeometry args={[1.66, 1.82, 0.4, 12]} />
				<meshStandardMaterial color='#694a37' roughness={0.84} />
			</mesh>

			{TOWER_POSTS.map(([xDir, zDir], index) => (
				<mesh
					key={`tower-post-${index}`}
					position={[xDir * 1.49, 6.56, zDir * 1.49]}
					castShadow
					receiveShadow
				>
					<boxGeometry args={[0.2, 0.67, 0.2]} />
					<meshStandardMaterial color='#5b3e30' roughness={0.86} />
				</mesh>
			))}

			<mesh position={[0, 7.54, 0]} castShadow receiveShadow>
				<coneGeometry args={[1.95, 2.78, 10]} />
				<meshStandardMaterial color='#59382a' roughness={0.82} />
			</mesh>
			<mesh position={[0, 9.09, 0]} castShadow receiveShadow>
				<sphereGeometry args={[0.22, 10, 10]} />
				<meshStandardMaterial color='#a28857' roughness={0.54} metalness={0.24} />
			</mesh>

			<mesh position={[0, 1.12, 1.32]} castShadow receiveShadow>
				<boxGeometry args={[0.88, 1.57, 0.16]} />
				<meshStandardMaterial color='#4a3024' roughness={0.84} />
			</mesh>

			<CylinderCollider args={[2.87, 1.36]} position={[0, 3.55, 0]} />
			<CuboidCollider args={[1.65, 0.34, 1.65]} position={[0, 0.34, 0]} />
		</RigidBody>
	);
}

export function Village() {
	return (
		<group>
			<MainHall />
			{HOUSES.map((house, index) => (
				<VillageHouse key={`house-${index}`} house={house} index={index} />
			))}
			<WatchTower />
		</group>
	);
}
