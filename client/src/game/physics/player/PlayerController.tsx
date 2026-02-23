import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CapsuleCollider, RigidBody, useRapier } from '@react-three/rapier';
import { PlayerAvatar } from '../../../entities/character/ui/PlayerAvatar.tsx';
import type { PlayerAvatarAnimationState } from '../../../entities/character/ui/PlayerAvatar.tsx';
import type { RapierRigidBody } from '@react-three/rapier';
import { MathUtils, Vector3 } from 'three';
import type { Group } from 'three';

const CAMERA_HEIGHT = 3;
const CAMERA_DISTANCE = 6;
const CAMERA_POSITION_SMOOTHNESS = 4.5;
const CAMERA_LOOK_SMOOTHNESS = 6.5;
const CAMERA_ROTATE_SENSITIVITY = 0.003;
const CAMERA_INVERT_Y = false;
const CAMERA_MIN_PITCH = -0.25;
const CAMERA_MAX_PITCH = 0.55;
const MOVE_SPEED = 7;
const DASH_SPEED = 18;
const DASH_DURATION = 0.14;
const DASH_COOLDOWN = 0.65;
const JUMP_VELOCITY = 8.5;
const COYOTE_TIME = 0.12;
const JUMP_BUFFER_TIME = 0.14;
const PLAYER_CAPSULE_HALF_HEIGHT = 0.5;
const PLAYER_CAPSULE_RADIUS = 0.35;
const GROUND_CHECK_EPSILON = 0.08;

const movementDirection = new Vector3();
const cameraForward = new Vector3();
const cameraRight = new Vector3();
const desiredCameraPosition = new Vector3();
const lookTarget = new Vector3();
const fallbackForwardDirection = new Vector3(0, 0, -1);

type MovementAction = 'forward' | 'backward' | 'left' | 'right';

const MOVEMENT_KEYS: Record<MovementAction, string[]> = {
	// Support both EN and RU keyboard layouts.
	forward: ['keyw', 'w', 'ц', 'arrowup'],
	backward: ['keys', 's', 'ы', 'arrowdown'],
	left: ['keya', 'a', 'ф', 'arrowleft'],
	right: ['keyd', 'd', 'в', 'arrowright'],
};

interface PlayerControllerProps {
	mouseSensitivity: number;
}

export function PlayerController(props: PlayerControllerProps) {
	const playerRef = useRef<Group>(null);
	const rigidBodyRef = useRef<RapierRigidBody>(null);
	const pressedKeysRef = useRef(new Set<string>());
	const cameraSensitivityRef = useRef(props.mouseSensitivity);
	const pointerPositionRef = useRef<{ x: number; y: number } | null>(null);
	const cameraYawRef = useRef(0);
	const cameraPitchRef = useRef(0.2);
	const smoothedCameraPositionRef = useRef(
		new Vector3(0, CAMERA_HEIGHT, CAMERA_DISTANCE),
	);
	const smoothedLookTargetRef = useRef(new Vector3(0, 1.2, 0));
	const avatarAnimationRef = useRef<PlayerAvatarAnimationState>({
		moveStrength: 0,
		isGrounded: true,
		isDashing: false,
		verticalSpeed: 0,
	});
	const dashDirectionRef = useRef(new Vector3(0, 0, -1));
	const dashActiveUntilRef = useRef(-Infinity);
	const dashCooldownUntilRef = useRef(-Infinity);
	const wasDashPressedRef = useRef(false);
	const jumpConsumedRef = useRef(false);
	const wasJumpPressedRef = useRef(false);
	const lastGroundedAtRef = useRef(-Infinity);
	const bufferedJumpUntilRef = useRef(-Infinity);
	const facingDirectionRef = useRef(new Vector3(0, 0, -1));
	const { camera } = useThree();
	const { world, rapier } = useRapier();

	useEffect(() => {
		camera.position.set(0, CAMERA_HEIGHT, CAMERA_DISTANCE);
		smoothedCameraPositionRef.current.copy(camera.position);
		smoothedLookTargetRef.current.set(0, 1.2, 0);
	}, [camera]);

	useEffect(() => {
		cameraSensitivityRef.current = props.mouseSensitivity;
	}, [props.mouseSensitivity]);

	useEffect(() => {
		const setPressedState = (event: KeyboardEvent, isPressed: boolean) => {
			const code = event.code.toLowerCase();
			const key = event.key.toLowerCase();

			if (isPressed) {
				pressedKeysRef.current.add(code);
				pressedKeysRef.current.add(key);
			} else {
				pressedKeysRef.current.delete(code);
				pressedKeysRef.current.delete(key);
			}
		};

		const onKeyDown = (event: KeyboardEvent) => {
			setPressedState(event, true);
			if (
				event.code === 'Space' ||
				event.key.startsWith('Arrow') ||
				event.code.startsWith('Arrow')
			) {
				event.preventDefault();
			}
		};

		const onKeyUp = (event: KeyboardEvent) => {
			setPressedState(event, false);
			if (
				event.code === 'Space' ||
				event.key.startsWith('Arrow') ||
				event.code.startsWith('Arrow')
			) {
				event.preventDefault();
			}
		};

		const onBlur = () => {
			pressedKeysRef.current.clear();
			pointerPositionRef.current = null;
			dashActiveUntilRef.current = -Infinity;
			dashCooldownUntilRef.current = -Infinity;
			wasDashPressedRef.current = false;
			jumpConsumedRef.current = false;
			wasJumpPressedRef.current = false;
			lastGroundedAtRef.current = -Infinity;
			bufferedJumpUntilRef.current = -Infinity;
		};

		const onMouseMove = (event: MouseEvent) => {
			const previousPointer = pointerPositionRef.current;
			pointerPositionRef.current = { x: event.clientX, y: event.clientY };

			const fallbackDeltaX = previousPointer
				? event.clientX - previousPointer.x
				: 0;
			const fallbackDeltaY = previousPointer
				? event.clientY - previousPointer.y
				: 0;

			const deltaX = event.movementX !== 0 ? event.movementX : fallbackDeltaX;
			const deltaY = event.movementY !== 0 ? event.movementY : fallbackDeltaY;
			const currentSensitivity =
				CAMERA_ROTATE_SENSITIVITY * cameraSensitivityRef.current;

			cameraYawRef.current -= deltaX * currentSensitivity;
			const verticalDirection = CAMERA_INVERT_Y ? -1 : 1;
			cameraPitchRef.current = MathUtils.clamp(
				cameraPitchRef.current + deltaY * currentSensitivity * verticalDirection,
				CAMERA_MIN_PITCH,
				CAMERA_MAX_PITCH,
			);
		};

		window.addEventListener('keydown', onKeyDown, { passive: false });
		window.addEventListener('keyup', onKeyUp, { passive: false });
		window.addEventListener('mousemove', onMouseMove);
		window.addEventListener('blur', onBlur);

		return () => {
			window.removeEventListener('keydown', onKeyDown);
			window.removeEventListener('keyup', onKeyUp);
			window.removeEventListener('mousemove', onMouseMove);
			window.removeEventListener('blur', onBlur);
		};
	}, []);

	useFrame((state, delta) => {
		const rigidBody = rigidBodyRef.current;
		const player = playerRef.current;
		if (!player || !rigidBody) {
			return;
		}

		const isPressed = (action: MovementAction) =>
			MOVEMENT_KEYS[action].some(key => pressedKeysRef.current.has(key));
		const isJumpPressed =
			pressedKeysRef.current.has('space') ||
			pressedKeysRef.current.has(' ') ||
			pressedKeysRef.current.has('spacebar');
		const isDashPressed =
			pressedKeysRef.current.has('shift') ||
			pressedKeysRef.current.has('shiftleft') ||
			pressedKeysRef.current.has('shiftright');

		const forwardInput =
			Number(isPressed('forward')) - Number(isPressed('backward'));
		const sideInput = Number(isPressed('right')) - Number(isPressed('left'));

		cameraForward
			.set(-Math.sin(cameraYawRef.current), 0, -Math.cos(cameraYawRef.current))
			.normalize();
		cameraRight.set(
			Math.cos(cameraYawRef.current),
			0,
			-Math.sin(cameraYawRef.current),
		);
		cameraRight.normalize();

		movementDirection
			.set(0, 0, 0)
			.addScaledVector(cameraForward, forwardInput)
			.addScaledVector(cameraRight, sideInput);

		if (movementDirection.lengthSq() > 0) {
			movementDirection.normalize();

			// Pure backward or pure strafe input should not change facing direction.
			const isPureBackwardInput = forwardInput < 0 && sideInput === 0;
			const isPureStrafeInput = sideInput !== 0 && forwardInput === 0;
			if (!isPureBackwardInput && !isPureStrafeInput) {
				facingDirectionRef.current
					.lerp(movementDirection, Math.min(1, delta * 10))
					.normalize();
			}
		}

		const dashJustPressed = isDashPressed && !wasDashPressedRef.current;
		wasDashPressedRef.current = isDashPressed;
		if (
			dashJustPressed &&
			state.clock.elapsedTime >= dashCooldownUntilRef.current
		) {
			const dashBaseDirection =
				movementDirection.lengthSq() > 0.0001
					? movementDirection
					: facingDirectionRef.current.lengthSq() > 0.0001
						? facingDirectionRef.current
						: fallbackForwardDirection;
			dashDirectionRef.current.copy(dashBaseDirection).normalize();
			dashActiveUntilRef.current = state.clock.elapsedTime + DASH_DURATION;
			dashCooldownUntilRef.current = state.clock.elapsedTime + DASH_COOLDOWN;
		}

		const position = rigidBody.translation();
		const groundRay = new rapier.Ray(
			{
				x: position.x,
				y: position.y - PLAYER_CAPSULE_HALF_HEIGHT,
				z: position.z,
			},
			{ x: 0, y: -1, z: 0 },
		);
		const isGrounded =
			world.castRay(
				groundRay,
				PLAYER_CAPSULE_RADIUS + GROUND_CHECK_EPSILON,
				true,
				undefined,
				undefined,
				undefined,
				rigidBody,
			) !== null;
		if (isGrounded) {
			lastGroundedAtRef.current = state.clock.elapsedTime;
			jumpConsumedRef.current = false;
		}

		const jumpJustPressed = isJumpPressed && !wasJumpPressedRef.current;
		wasJumpPressedRef.current = isJumpPressed;
		if (jumpJustPressed) {
			bufferedJumpUntilRef.current = state.clock.elapsedTime + JUMP_BUFFER_TIME;
		}

		const canUseCoyote =
			state.clock.elapsedTime - lastGroundedAtRef.current <= COYOTE_TIME;
		const hasBufferedJump =
			state.clock.elapsedTime <= bufferedJumpUntilRef.current;
		const shouldJump =
			hasBufferedJump && canUseCoyote && !jumpConsumedRef.current;
		if (shouldJump) {
			jumpConsumedRef.current = true;
			lastGroundedAtRef.current = -Infinity;
			bufferedJumpUntilRef.current = -Infinity;
		}

		const currentVelocity = rigidBody.linvel();
		const verticalVelocity = shouldJump ? JUMP_VELOCITY : currentVelocity.y;
		const isDashing = state.clock.elapsedTime <= dashActiveUntilRef.current;
		const horizontalDirection = isDashing
			? dashDirectionRef.current
			: movementDirection;
		const horizontalSpeed = isDashing ? DASH_SPEED : MOVE_SPEED;
		rigidBody.setLinvel(
			{
				x: horizontalDirection.x * horizontalSpeed,
				y: verticalVelocity,
				z: horizontalDirection.z * horizontalSpeed,
			},
			true,
		);
		avatarAnimationRef.current.moveStrength = MathUtils.clamp(
			horizontalDirection.length(),
			0,
			1,
		);
		avatarAnimationRef.current.isGrounded = isGrounded;
		avatarAnimationRef.current.isDashing = isDashing;
		avatarAnimationRef.current.verticalSpeed = verticalVelocity;

		const yaw = Math.atan2(
			facingDirectionRef.current.x,
			facingDirectionRef.current.z,
		);
		player.rotation.y = MathUtils.lerp(
			player.rotation.y,
			yaw,
			Math.min(1, delta * 10),
		);

		const horizontalDistance =
			Math.cos(cameraPitchRef.current) * CAMERA_DISTANCE;
		const verticalOffset =
			CAMERA_HEIGHT + Math.sin(cameraPitchRef.current) * CAMERA_DISTANCE * 0.6;
		desiredCameraPosition.set(
			position.x + Math.sin(cameraYawRef.current) * horizontalDistance,
			position.y + verticalOffset,
			position.z + Math.cos(cameraYawRef.current) * horizontalDistance,
		);

		const positionAlpha = 1 - Math.exp(-CAMERA_POSITION_SMOOTHNESS * delta);
		const lookAlpha = 1 - Math.exp(-CAMERA_LOOK_SMOOTHNESS * delta);
		smoothedCameraPositionRef.current.lerp(
			desiredCameraPosition,
			positionAlpha,
		);
		camera.position.copy(smoothedCameraPositionRef.current);
		lookTarget.set(position.x, position.y + 1.2, position.z);
		smoothedLookTargetRef.current.lerp(lookTarget, lookAlpha);
		camera.lookAt(smoothedLookTargetRef.current);
	});

	return (
		<RigidBody
			ref={rigidBodyRef}
			type='dynamic'
			colliders={false}
			position={[0, 3, 0]}
			canSleep={false}
			enabledRotations={[false, false, false]}
			ccd
			linearDamping={8}
		>
			<CapsuleCollider args={[0.5, 0.35]} friction={0.2} />
			<group ref={playerRef}>
				<PlayerAvatar animationRef={avatarAnimationRef} />
			</group>
		</RigidBody>
	);
}
