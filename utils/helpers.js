export function randomAgentId() {
  const ids = ["1", "2", "3", "4", "5"];
  return ids[Math.floor(Math.random() * ids.length)];
}
