import { useState } from 'react';
import { GameMenu } from '../features/menu/ui/GameMenu.tsx';
import { WorldScene } from '../game/world/WorldScene.tsx';

export default function App() {
	const [mouseSensitivity, setMouseSensitivity] = useState(100);

	return (
		<main className='app'>
			<WorldScene mouseSensitivity={mouseSensitivity / 100} />
			<section className='hud'>
				<p className='hud__label'>Prototype</p>
				<h1 className='hud__title'>Rebirth Online</h1>
				<p className='hud__hint'>
					WASD/Arrows move, Space jump, Shift dash, mouse/touchpad rotate camera
				</p>
			</section>
			<GameMenu
				mouseSensitivity={mouseSensitivity}
				onMouseSensitivityChange={setMouseSensitivity}
			/>
		</main>
	);
}
