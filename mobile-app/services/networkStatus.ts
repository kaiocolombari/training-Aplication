export type NetworkStatus = "checking" | "online" | "offline";

let status: NetworkStatus = "checking";
let consecutiveSuccesses = 0;
const listeners = new Set<(next: NetworkStatus) => void>();

function publish(next: NetworkStatus) {
  if (status === next) return;
  status = next;
  listeners.forEach(listener => listener(next));
}

export function getNetworkStatus() {
  return status;
}

export function subscribeNetworkStatus(listener: (next: NetworkStatus) => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function reportApiReachable() {
  consecutiveSuccesses += 1;
  publish(consecutiveSuccesses >= 2 ? "online" : "checking");
}

export function reportApiUnavailable() {
  consecutiveSuccesses = 0;
  publish("offline");
}
