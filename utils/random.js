export function randomAgent(agents) {
  if (!agents.length) return null;
  return agents[Math.floor(Math.random() * agents.length)];
}
