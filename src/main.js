// filepath: src/main.js
// Entry point. Imported by index.html via <script type="module">.
import { mountGame } from './dom.js';

window.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('app');
  if (root) mountGame(root);
});
