import './style.css';

const app = document.querySelector<HTMLElement>('#app');
if (!app) {
  throw new Error('Element #app fehlt in index.html');
}

// Platzhalter, bis die Spielidee im Konzept steht.
const title = document.createElement('h1');
title.textContent = 'Evolve Everything';

const status = document.createElement('p');
status.textContent = 'Hier entsteht ein Spiel.';

app.append(title, status);
