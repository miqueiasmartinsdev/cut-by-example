// Style tokens — copy the values from the style pack's style.json.
export const STYLE = {
	palette: {bgDark: '#1c1c1e', bgLight: '#f2f1ee', text: '#ffffff', textDark: '#141416', accent: '#e0242a', muted: '#8a8a90'},
	font: '"Inter", "Segoe UI", "Helvetica Neue", Arial, sans-serif',
	radius: 20,
	captions: {y: 0.8, size: 64},
	layout: {title: [0.06, 0.3], visual: [0.3, 0.68], speaker: [0.68, 1.0]},
	music: {volume: 0.1},
};
export type Theme = 'dark' | 'light';
