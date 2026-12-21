import { CityName } from "@/data/Cities";

export const isRouteMatchingCityFilter = (
  fromCity: CityName,
  toCity: CityName,
  selectedCities: CityName[],
): boolean => {
  if (selectedCities.length === 0) {
    return true;
  }
  return selectedCities.includes(fromCity) || selectedCities.includes(toCity);
};

export const getOnegraphTableCities = (
  availableCities: CityName[],
  selectedCities: CityName[],
): CityName[] => {
  if (selectedCities.length < 2) {
    return availableCities;
  }

  const selected = new Set(selectedCities);
  const filteredCities = availableCities.filter((city) => selected.has(city));
  return filteredCities.length >= 2 ? filteredCities : availableCities;
};
