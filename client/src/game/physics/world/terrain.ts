import { PlaneGeometry } from 'three';

export const TERRAIN_SIZE = 220;
export const TERRAIN_HALF_SIZE = TERRAIN_SIZE / 2;
export const TERRAIN_SEGMENTS = 160;

export const WORLD_WALL_HEIGHT = 20;
export const WORLD_WALL_THICKNESS = 2;

function fract(value: number): number {
	return value - Math.floor(value);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
	const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
	return t * t * (3 - 2 * t);
}

function hashNoise(x: number, z: number): number {
	return fract(Math.sin(x * 127.1 + z * 311.7) * 43758.5453123);
}

function valueNoise(x: number, z: number): number {
	const x0 = Math.floor(x);
	const z0 = Math.floor(z);
	const x1 = x0 + 1;
	const z1 = z0 + 1;
	const tx = fract(x);
	const tz = fract(z);

	const sx = tx * tx * (3 - 2 * tx);
	const sz = tz * tz * (3 - 2 * tz);

	const n00 = hashNoise(x0, z0);
	const n10 = hashNoise(x1, z0);
	const n01 = hashNoise(x0, z1);
	const n11 = hashNoise(x1, z1);

	const nx0 = n00 + (n10 - n00) * sx;
	const nx1 = n01 + (n11 - n01) * sx;
	return nx0 + (nx1 - nx0) * sz;
}

function lerp(from: number, to: number, t: number): number {
	return from + (to - from) * t;
}

export function sampleTerrainHeight(x: number, z: number): number {
	const radiusFromCenter = Math.hypot(x, z);

	const broadNoise = (valueNoise(x * 0.03, z * 0.03) - 0.5) * 4.8;
	const detailNoise = (valueNoise(x * 0.08 + 120, z * 0.08 - 70) - 0.5) * 1.8;
	const wave = Math.sin(x * 0.05) * 1.1 + Math.cos(z * 0.04) * 0.9;
	let height = broadNoise + detailNoise + wave;

	const edgeBlend = smoothstep(
		TERRAIN_HALF_SIZE * 0.58,
		TERRAIN_HALF_SIZE * 0.98,
		radiusFromCenter,
	);
	const ridgeNoise = valueNoise(x * 0.045 + 300, z * 0.045 - 90);
	const directionalBoost =
		smoothstep(TERRAIN_HALF_SIZE * 0.35, TERRAIN_HALF_SIZE * 0.95, -z) * 3.4 +
		smoothstep(TERRAIN_HALF_SIZE * 0.4, TERRAIN_HALF_SIZE * 0.95, -x) * 2.7;
	const rimMountains = edgeBlend * edgeBlend * (8 + ridgeNoise * 12 + directionalBoost);
	height += rimMountains;

	const spawnBlend = 1 - smoothstep(0, 24, radiusFromCenter);
	height = lerp(height, 0.2, spawnBlend * 0.92);

	const villageDistance = Math.hypot(x - 24, z + 18);
	const villageBlend = 1 - smoothstep(0, 30, villageDistance);
	const villageBase = 0.65 + Math.sin(x * 0.11 + z * 0.07) * 0.12;
	height = lerp(height, villageBase, villageBlend * 0.86);

	return Math.min(26, Math.max(-2.2, height));
}

export function createTerrainGeometry(): PlaneGeometry {
	const geometry = new PlaneGeometry(
		TERRAIN_SIZE,
		TERRAIN_SIZE,
		TERRAIN_SEGMENTS,
		TERRAIN_SEGMENTS,
	);
	geometry.rotateX(-Math.PI / 2);

	const positions = geometry.attributes.position;
	for (let vertexIndex = 0; vertexIndex < positions.count; vertexIndex += 1) {
		const x = positions.getX(vertexIndex);
		const z = positions.getZ(vertexIndex);
		const y = sampleTerrainHeight(x, z);
		positions.setY(vertexIndex, y);
	}

	positions.needsUpdate = true;
	geometry.computeVertexNormals();
	return geometry;
}
