import { CityName } from "@/data/Cities";
import { PriceItem } from "@/interfaces/formula-page";
import { GetPricesProductPrice } from "@/interfaces/get-prices";

/**
 * Find the city with the highest sell price, skipping excluded cities.
 * Returns null when there is no sell data or no sellable city remains.
 */
export const findBestSellPrice = (
  sell: GetPricesProductPrice | undefined,
  excludedCities: CityName[],
): PriceItem | null => {
  if (!sell) {
    return null;
  }

  const sellableCities = Object.keys(sell).filter((city) => !excludedCities.includes(city));
  if (sellableCities.length === 0) {
    return null;
  }

  let sellCity: CityName = sellableCities[0];
  let sellVariation = 0;
  const sellPrice = sellableCities.reduce((acc, city) => {
    const { price, variation } = sell[city];
    if (price && price > acc) {
      sellCity = city;
      sellVariation = variation;
      return price;
    }
    return acc;
  }, 0);

  return {
    price: sellPrice,
    city: sellCity,
    variation: sellVariation,
  };
};
