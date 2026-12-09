import { openMeteoProvider } from "./openMeteoProvider.js";

const providers = new Map([[openMeteoProvider.id, openMeteoProvider]]);
let activeProviderId = openMeteoProvider.id;

export function registerWeatherProvider(provider) {
  if (provider?.id) {
    providers.set(provider.id, provider);
  }
}

export function setActiveWeatherProvider(providerId) {
  if (providers.has(providerId)) {
    activeProviderId = providerId;
  }
}

export function getWeatherProvider(providerId = activeProviderId) {
  return providers.get(providerId) || openMeteoProvider;
}

export async function fetchWeatherForLocation(location, options = {}) {
  const provider = getWeatherProvider(options.providerId);
  return provider.fetchWeather(location, options);
}
