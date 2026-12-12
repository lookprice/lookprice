import React from "react";
import { ListingCardImage } from "../../components/marketplace/ListingCardImage";
import { formatFuelType, formatTransmission } from "../../utils/formatUtils";
import {
  formatCategory,
  formatLocation,
  getSquareMeters,
  MainTab,
} from "./marketplaceHelpers";

interface MarketplaceListTableProps {
  listings: any[];
  visibleCount: number;
  isDarkMode: boolean;
  mainTab: MainTab;
  rePropertyType: string;
  reFihristTab: string;
  onSelectListing: (listing: any) => void;
}

export const MarketplaceListTable: React.FC<MarketplaceListTableProps> = ({
  listings,
  visibleCount,
  isDarkMode,
  mainTab,
  rePropertyType,
  reFihristTab,
  onSelectListing,
}) => {
  return (
    <div className={`overflow-x-auto rounded-2xl border ${isDarkMode ? "border-slate-800 bg-slate-950/90 shadow-xl" : "border-slate-200 bg-white shadow-md"}`}>
      <table className="w-full text-left text-xs border-collapse min-w-[900px]">
        <thead>
          <tr className={`${isDarkMode ? "bg-slate-900 border-slate-800 text-slate-300" : "bg-slate-100 border-slate-200 text-slate-700"} border-b font-black uppercase text-[11px] tracking-wider`}>
            <th className={`p-3 text-right font-black uppercase text-[11px] tracking-wider text-rose-600 dark:text-rose-400 border-r sticky left-0 z-20 shadow-md ${isDarkMode ? "bg-slate-900 border-slate-800" : "bg-slate-100 border-slate-200"} min-w-[130px]`}>
              Fiyat
            </th>
            <th className={`p-3 w-36 text-center border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>Fotoğraf</th>
            {mainTab === "vehicle" ? (
              <>
                <th className={`p-3 border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>Marka</th>
                <th className={`p-3 border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>Yakıt</th>
                <th className={`p-3 border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>Model</th>
                <th className={`p-3 border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"} min-w-[220px]`}>İlan Başlığı</th>
                <th className={`p-3 text-center border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>Yıl</th>
                <th className={`p-3 text-right border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>KM</th>
                <th className={`p-3 text-center border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>Vites Tipi</th>
                <th className={`p-3 ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>İl / İlçe</th>
              </>
            ) : (
              <>
                <th className={`p-3 border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>Kategori / Tip</th>
                {rePropertyType === "land" ? (
                  <th className={`p-3 text-center border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>Koçan Tipi</th>
                ) : (
                  <th className={`p-3 text-center border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>Oda</th>
                )}
                <th className={`p-3 text-right border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>{rePropertyType === "land" ? "Arsa Alanı" : "m² (Net)"}</th>
                <th className={`p-3 border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"} min-w-[220px]`}>İlan Başlığı</th>
                {rePropertyType === "land" ? (
                  <th className={`p-3 text-center border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>İmar Durumu</th>
                ) : (
                  <th className={`p-3 text-center border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>Isınma / Kat</th>
                )}
                <th className={`p-3 text-center border-r ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>İlan Tarihi</th>
                <th className={`p-3 ${isDarkMode ? "border-slate-800" : "border-slate-200"}`}>İl / İlçe</th>
              </>
            )}
          </tr>
        </thead>
        <tbody className={`divide-y ${isDarkMode ? "divide-slate-800/60" : "divide-slate-200"}`}>
          {listings.slice(0, visibleCount).map((listing: any, idx: number) => {
            const price = Math.round(Number(listing.price) || 0).toLocaleString('tr-TR');
            const currency = listing.currency || 'TL';
            const dateStr = listing.created_at
              ? new Date(listing.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
              : '12 Ağustos 2026';
            const loc = formatLocation(listing);

            if (mainTab === "vehicle" || listing.listing_type === "vehicle") {
              const brand = listing.brand || listing.sector_data?.brand || "-";

              const rawFuel = listing.fuel_type || listing.sector_data?.fuel_type || listing.sector_data?.fuel || listing.fuel;
              const fuelType = formatFuelType(rawFuel);

              const rawTrans = listing.transmission || listing.sector_data?.transmission || listing.sector_data?.vites || listing.vites;
              const transType = formatTransmission(rawTrans);

              const model = listing.sector_data?.model || listing.category || "-";
              const year = listing.year || listing.sector_data?.year || listing.sector_data?.model_year || "-";
              const km = listing.mileage
                ? Math.round(Number(listing.mileage)).toLocaleString('tr-TR')
                : (listing.sector_data?.km ? Number(listing.sector_data.km).toLocaleString('tr-TR') : "-");

              return (
                <tr
                  key={`marketplace-vehicle-${listing.id || idx}-${idx}`}
                  className={`transition-colors border-b ${isDarkMode ? "hover:bg-blue-950/30 border-slate-800/50" : "hover:bg-slate-50 border-slate-200"} group`}
                >
                  <td className={`p-3 text-right font-black text-rose-600 dark:text-rose-500 text-sm md:text-base border-r ${isDarkMode ? "border-slate-800/60 bg-slate-950 group-hover:bg-blue-950/40" : "border-slate-200 bg-white group-hover:bg-slate-50"} sticky left-0 z-10 shadow-md align-middle whitespace-nowrap`}>
                    {price} {currency}
                  </td>
                  <td className={`p-2 border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle`}>
                    <ListingCardImage
                      listing={listing}
                      aspect="aspect-[4/3]"
                      className="w-32 h-20 rounded-xl"
                      disableCarousel={true}
                      disableBadges={true}
                      onImageClick={() => onSelectListing(listing)}
                    />
                  </td>
                  <td className={`p-3 font-bold ${isDarkMode ? "text-slate-200" : "text-slate-800"} border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle whitespace-nowrap`}>
                    {brand}
                  </td>
                  <td className={`p-3 font-semibold ${isDarkMode ? "text-amber-400" : "text-amber-600"} border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle whitespace-nowrap`}>
                    {fuelType}
                  </td>
                  <td className={`p-3 ${isDarkMode ? "text-slate-300" : "text-slate-700"} border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle whitespace-nowrap`}>
                    {model}
                  </td>
                  <td className={`p-3 border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle`}>
                    <div
                      onClick={() => onSelectListing(listing)}
                      className={`font-bold hover:text-blue-400 cursor-pointer line-clamp-2 leading-snug ${isDarkMode ? "text-white" : "text-slate-900"}`}
                    >
                      {listing.title}
                    </div>
                    {listing.store_name && (
                      <span className={`text-[10px] font-semibold block mt-1 ${isDarkMode ? "text-amber-400" : "text-amber-600"}`}>
                        {listing.store_name}
                      </span>
                    )}
                  </td>
                  <td className={`p-3 text-center font-bold ${isDarkMode ? "text-slate-300" : "text-slate-800"} border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle whitespace-nowrap`}>
                    {year}
                  </td>
                  <td className={`p-3 text-right font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-800"} border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle whitespace-nowrap`}>
                    {km}
                  </td>
                  <td className={`p-3 text-center font-bold ${isDarkMode ? "text-blue-400" : "text-blue-600"} text-xs border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle whitespace-nowrap`}>
                    {transType}
                  </td>
                  <td className={`p-3 ${isDarkMode ? "text-slate-300" : "text-slate-600"} text-[11px] align-middle whitespace-nowrap`}>
                    {loc}
                  </td>
                </tr>
              );
            } else {
              const reType = formatCategory(listing);
              const rooms = listing.room_count || listing.sector_data?.rooms || listing.sector_data?.oda || "-";

              const sqVal = getSquareMeters(listing);
              const isLand = listing.sector_data?.type === 'land' || listing.sector_data?.property_type === 'land' || listing.type === 'land' || (listing.category || '').toLowerCase().includes('land') || (listing.category || '').toLowerCase().includes('arsa');
              const m2 = sqVal ? (isLand ? `${sqVal}` : `${sqVal} m²`) : "-";

              const isRent = listing.listing_intent === 'rent' || listing.intent === 'rent' || listing.sector_data?.listing_intent === 'rent' || listing.sector_data?.intent === 'rent' || listing.fihrist_type === 'kiralik' || reFihristTab === 'kiralik';

              const rawKocan = listing.kocan_type || listing.kktc_title_type || listing.deed_type || listing.sector_data?.kocan_type || listing.sector_data?.kktc_title_type || listing.sector_data?.deed_type || listing.sector_data?.kocan || listing.sector_data?.title_deed;
              const kocanTipi = isRent ? "-" : (rawKocan || "-");

              const rawImar = listing.zoning_status || listing.imar_durumu || listing.zoning || listing.sector_data?.zoning_status || listing.sector_data?.imar_durumu || listing.sector_data?.zoning || listing.sector_data?.zoning_type;
              const imarDurumu = rawImar || "-";

              const heating = listing.sector_data?.heating || listing.sector_data?.building_age || listing.sector_data?.floor || "-";

              return (
                <tr
                  key={`marketplace-re-${listing.id || idx}-${idx}`}
                  className={`transition-colors border-b ${isDarkMode ? "hover:bg-blue-950/30 border-slate-800/50" : "hover:bg-slate-50 border-slate-200"} group`}
                >
                  <td className={`p-3 text-right font-black text-rose-600 dark:text-rose-500 text-sm md:text-base border-r ${isDarkMode ? "border-slate-800/60 bg-slate-950 group-hover:bg-blue-950/40" : "border-slate-200 bg-white group-hover:bg-slate-50"} sticky left-0 z-10 shadow-md align-middle whitespace-nowrap`}>
                    {price} {currency}
                  </td>
                  <td className={`p-2 border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle`}>
                    <ListingCardImage
                      listing={listing}
                      aspect="aspect-[4/3]"
                      className="w-32 h-20 rounded-xl"
                      disableCarousel={true}
                      disableBadges={true}
                      onImageClick={() => onSelectListing(listing)}
                    />
                  </td>
                  <td className={`p-3 font-bold ${isDarkMode ? "text-amber-300" : "text-amber-600"} border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle whitespace-nowrap`}>
                    {reType}
                  </td>
                  {rePropertyType === "land" ? (
                    <td className={`p-3 text-center font-bold ${isDarkMode ? "text-slate-200" : "text-slate-800"} border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle whitespace-nowrap`}>
                      {kocanTipi}
                    </td>
                  ) : (
                    <td className={`p-3 text-center font-bold ${isDarkMode ? "text-slate-200" : "text-slate-800"} border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle whitespace-nowrap`}>
                      {rooms}
                    </td>
                  )}
                  <td className={`p-3 text-right font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-800"} border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle whitespace-nowrap`}>
                    {m2}
                  </td>
                  <td className={`p-3 border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle`}>
                    <div
                      onClick={() => onSelectListing(listing)}
                      className={`font-bold hover:text-blue-400 cursor-pointer line-clamp-2 leading-snug ${isDarkMode ? "text-white" : "text-slate-900"}`}
                    >
                      {listing.title}
                    </div>
                    {listing.store_name && (
                      <span className={`text-[10px] font-semibold block mt-1 ${isDarkMode ? "text-amber-400" : "text-amber-600"}`}>
                        {listing.store_name}
                      </span>
                    )}
                  </td>
                  {rePropertyType === "land" ? (
                    <td className={`p-3 text-center ${isDarkMode ? "text-slate-400" : "text-slate-600"} border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle whitespace-nowrap`}>
                      {imarDurumu}
                    </td>
                  ) : (
                    <td className={`p-3 text-center ${isDarkMode ? "text-slate-400" : "text-slate-600"} border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle whitespace-nowrap`}>
                      {heating}
                    </td>
                  )}
                  <td className={`p-3 text-center ${isDarkMode ? "text-slate-400" : "text-slate-600"} text-[11px] border-r ${isDarkMode ? "border-slate-800/60" : "border-slate-200"} align-middle whitespace-nowrap`}>
                    {dateStr}
                  </td>
                  <td className={`p-3 ${isDarkMode ? "text-slate-300" : "text-slate-600"} text-[11px] align-middle whitespace-nowrap`}>
                    {loc}
                  </td>
                </tr>
              );
            }
          })}
        </tbody>
      </table>
    </div>
  );
};
