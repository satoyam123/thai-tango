import { render } from 'preact';
import { App } from './App';
import { initStore } from './lib/store';
import './lib/settings';
import './styles.css';

initStore();
render(<App />, document.getElementById('app')!);
