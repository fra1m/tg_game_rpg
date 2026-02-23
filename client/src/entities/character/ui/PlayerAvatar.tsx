import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';
import type { Group } from 'three';
import type { MutableRefObject } from 'react';

const BASE_Y = -0.85;
const WALK_FREQUENCY = 9;
const WALK_ARM_SWING = 0.72;
const WALK_LEG_SWING = 0.9;
const WALK_BOB = 0.045;

export interface PlayerAvatarAnimationState {
	moveStrength: number;
	isGrounded: boolean;
	isDashing: boolean;
	verticalSpeed: number;
}

interface PlayerAvatarProps {
	animationRef: MutableRefObject<PlayerAvatarAnimationState>;
}

export function PlayerAvatar(props: PlayerAvatarProps) {
	const rootRef = useRef<Group>(null);
	const torsoRef = useRef<Group>(null);
	const headRef = useRef<Group>(null);
	const leftArmRef = useRef<Group>(null);
	const rightArmRef = useRef<Group>(null);
	const leftLegRef = useRef<Group>(null);
	const rightLegRef = useRef<Group>(null);
	const cloakRef = useRef<Group>(null);

	const moveBlendRef = useRef(0);
	const airBlendRef = useRef(0);
	const dashBlendRef = useRef(0);

	useFrame((state, delta) => {
		const root = rootRef.current;
		const torso = torsoRef.current;
		const head = headRef.current;
		const leftArm = leftArmRef.current;
		const rightArm = rightArmRef.current;
		const leftLeg = leftLegRef.current;
		const rightLeg = rightLegRef.current;
		const cloak = cloakRef.current;
		if (
			!root ||
			!torso ||
			!head ||
			!leftArm ||
			!rightArm ||
			!leftLeg ||
			!rightLeg ||
			!cloak
		) {
			return;
		}

		const animation = props.animationRef.current;

		moveBlendRef.current = MathUtils.damp(
			moveBlendRef.current,
			MathUtils.clamp(animation.moveStrength, 0, 1),
			7,
			delta,
		);
		airBlendRef.current = MathUtils.damp(
			airBlendRef.current,
			animation.isGrounded ? 0 : 1,
			10,
			delta,
		);
		dashBlendRef.current = MathUtils.damp(
			dashBlendRef.current,
			animation.isDashing ? 1 : 0,
			14,
			delta,
		);

		const walkBlend =
			moveBlendRef.current * (1 - airBlendRef.current) * (1 - dashBlendRef.current);
		const phase = state.clock.elapsedTime * WALK_FREQUENCY;
		const armSwing = Math.sin(phase) * WALK_ARM_SWING * walkBlend;
		const legSwing = Math.sin(phase + Math.PI) * WALK_LEG_SWING * walkBlend;
		const bob = Math.abs(Math.sin(phase * 0.5)) * WALK_BOB * walkBlend;

		const upwardRatio = MathUtils.clamp(animation.verticalSpeed / 9, 0, 1);
		const downwardRatio = MathUtils.clamp(-animation.verticalSpeed / 11, 0, 1);

		root.position.y = BASE_Y + bob - airBlendRef.current * 0.03 + dashBlendRef.current * 0.02;
		torso.rotation.x =
			-dashBlendRef.current * 0.48 +
			airBlendRef.current * (-0.08 + downwardRatio * 0.14);
		head.rotation.x =
			dashBlendRef.current * 0.2 +
			airBlendRef.current * (0.1 - downwardRatio * 0.06);

		leftArm.rotation.x =
			armSwing +
			dashBlendRef.current * 0.95 +
			airBlendRef.current * (-0.78 + downwardRatio * 0.5);
		rightArm.rotation.x =
			-armSwing +
			dashBlendRef.current * 0.95 +
			airBlendRef.current * (-0.78 + downwardRatio * 0.5);

		leftLeg.rotation.x =
			legSwing +
			dashBlendRef.current * -0.55 +
			airBlendRef.current * (0.62 + upwardRatio * 0.25 - downwardRatio * 0.92);
		rightLeg.rotation.x =
			-legSwing +
			dashBlendRef.current * -0.55 +
			airBlendRef.current * (0.62 + upwardRatio * 0.25 - downwardRatio * 0.92);

		cloak.rotation.x =
			0.1 +
			dashBlendRef.current * 0.34 +
			walkBlend * 0.08 +
			airBlendRef.current * (0.1 + downwardRatio * 0.24);
	});

	return (
		<group ref={rootRef} position={[0, BASE_Y, 0]}>
			<group ref={headRef} position={[0, 1.62, 0]}>
				<mesh castShadow receiveShadow>
					<sphereGeometry args={[0.21, 24, 24]} />
					<meshStandardMaterial color='#f1cfad' roughness={0.45} />
				</mesh>
				<mesh position={[0, -0.32, 0]} castShadow receiveShadow>
					<cylinderGeometry args={[0.16, 0.2, 0.32, 16]} />
					<meshStandardMaterial color='#3a2b20' roughness={0.6} />
				</mesh>
			</group>

			<group ref={torsoRef} position={[0, 0.95, 0]}>
				<mesh castShadow receiveShadow>
					<boxGeometry args={[0.56, 0.66, 0.34]} />
					<meshStandardMaterial color='#2f4f7f' roughness={0.45} />
				</mesh>
				<mesh position={[0, 0.07, 0.23]} castShadow receiveShadow>
					<planeGeometry args={[0.24, 0.22]} />
					<meshStandardMaterial color='#c8b365' roughness={0.4} />
				</mesh>
			</group>

			<group ref={leftArmRef} position={[-0.36, 1.12, 0]}>
				<mesh position={[0, -0.2, 0]} castShadow receiveShadow>
					<capsuleGeometry args={[0.08, 0.42, 8, 12]} />
					<meshStandardMaterial color='#6f8597' roughness={0.55} />
				</mesh>
			</group>

			<group ref={rightArmRef} position={[0.36, 1.12, 0]}>
				<mesh position={[0, -0.2, 0]} castShadow receiveShadow>
					<capsuleGeometry args={[0.08, 0.42, 8, 12]} />
					<meshStandardMaterial color='#6f8597' roughness={0.55} />
				</mesh>
			</group>

			<group ref={leftLegRef} position={[-0.15, 0.66, 0]}>
				<mesh position={[0, -0.23, 0]} castShadow receiveShadow>
					<capsuleGeometry args={[0.1, 0.46, 8, 12]} />
					<meshStandardMaterial color='#2a2f4c' roughness={0.5} />
				</mesh>
				<mesh position={[0, -0.62, 0.07]} castShadow receiveShadow>
					<boxGeometry args={[0.2, 0.12, 0.32]} />
					<meshStandardMaterial color='#523c2e' roughness={0.75} />
				</mesh>
			</group>

			<group ref={rightLegRef} position={[0.15, 0.66, 0]}>
				<mesh position={[0, -0.23, 0]} castShadow receiveShadow>
					<capsuleGeometry args={[0.1, 0.46, 8, 12]} />
					<meshStandardMaterial color='#2a2f4c' roughness={0.5} />
				</mesh>
				<mesh position={[0, -0.62, 0.07]} castShadow receiveShadow>
					<boxGeometry args={[0.2, 0.12, 0.32]} />
					<meshStandardMaterial color='#523c2e' roughness={0.75} />
				</mesh>
			</group>

			<group ref={cloakRef} position={[0, 0.9, -0.19]}>
				<mesh castShadow receiveShadow rotation={[0.1, 0, 0]}>
					<boxGeometry args={[0.48, 0.62, 0.03]} />
					<meshStandardMaterial color='#5f2333' roughness={0.5} />
				</mesh>
			</group>
		</group>
	);
}
