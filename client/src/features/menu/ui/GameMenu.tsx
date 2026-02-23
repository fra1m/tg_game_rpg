import { useState } from 'react';

type MenuTab = 'game' | 'graphics' | 'controls';

interface TabDefinition {
	id: MenuTab;
	label: string;
}

const TABS: TabDefinition[] = [
	{ id: 'game', label: 'Игра' },
	{ id: 'graphics', label: 'Графика' },
	{ id: 'controls', label: 'Управление' },
];

interface GameMenuProps {
	mouseSensitivity: number;
	onMouseSensitivityChange: (value: number) => void;
}

export function GameMenu(props: GameMenuProps) {
	const [isOpen, setIsOpen] = useState(true);
	const [activeTab, setActiveTab] = useState<MenuTab>('game');

	let tabContent;

	if (activeTab === 'game') {
		tabContent = (
			<div className='game-menu__content'>
				<div className='game-menu__row'>
					<span>Режим игры</span>
					<select defaultValue='adventure'>
						<option value='adventure'>Приключение</option>
						<option value='hardcore'>Хардкор</option>
					</select>
				</div>
				<div className='game-menu__row'>
					<span>Автосохранение</span>
					<input type='checkbox' defaultChecked />
				</div>
				<div className='game-menu__row'>
					<span>Подсказки</span>
					<input type='checkbox' defaultChecked />
				</div>
			</div>
		);
	} else if (activeTab === 'graphics') {
		tabContent = (
			<div className='game-menu__content'>
				<div className='game-menu__row'>
					<span>Качество</span>
					<select defaultValue='high'>
						<option value='low'>Низкое</option>
						<option value='medium'>Среднее</option>
						<option value='high'>Высокое</option>
					</select>
				</div>
				<div className='game-menu__row'>
					<span>Тени</span>
					<input type='checkbox' defaultChecked />
				</div>
				<div className='game-menu__row'>
					<span>Дальность тумана</span>
					<input type='range' min={20} max={180} defaultValue={120} />
				</div>
			</div>
		);
	} else {
		tabContent = (
			<div className='game-menu__content'>
				<div className='game-menu__row game-menu__row--static'>
					<span>Движение</span>
					<span>W / A / S / D</span>
				</div>
				<div className='game-menu__row game-menu__row--static'>
					<span>Прыжок</span>
					<span>Space</span>
				</div>
				<div className='game-menu__row game-menu__row--static'>
					<span>Рывок</span>
					<span>Shift</span>
				</div>
				<div className='game-menu__row game-menu__row--static'>
					<span>Поворот камеры</span>
					<span>Mouse / Touchpad</span>
				</div>
				<div className='game-menu__row'>
					<span>Чувствительность мыши</span>
					<div className='game-menu__control-inline'>
						<input
							type='range'
							min={20}
							max={220}
							step={5}
							value={props.mouseSensitivity}
							onChange={(event) =>
								props.onMouseSensitivityChange(Number(event.target.value))
							}
						/>
						<span>{props.mouseSensitivity}%</span>
					</div>
				</div>
			</div>
		);
	}

	return (
		<section className='game-menu-wrap'>
			<button className='menu-toggle' onClick={() => setIsOpen((prev) => !prev)}>
				{isOpen ? 'Скрыть меню' : 'Открыть меню'}
			</button>

			{isOpen && (
				<div className='game-menu'>
					<div className='game-menu__tabs'>
						{TABS.map((tab) => (
							<button
								key={tab.id}
								className={`game-menu__tab ${activeTab === tab.id ? 'is-active' : ''}`}
								onClick={() => setActiveTab(tab.id)}
							>
								{tab.label}
							</button>
						))}
					</div>
					{tabContent}
				</div>
			)}
		</section>
	);
}
