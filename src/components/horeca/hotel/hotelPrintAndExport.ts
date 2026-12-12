import { formatDateTimeTR } from "../../../utils/formatUtils";
import { HotelRoom } from "./hotelTypes";

// Official Law Enforcement (Polis / Jandarma / İçişleri KBS) Guest Manifest Print Function
export const printKbsManifestHtml = (
  rooms: HotelRoom[],
  formatDisplayDate: (dateStr?: string, customFormat?: string) => string,
  targetRoomsList?: HotelRoom[]
): void => {
  const safeRooms = Array.isArray(rooms) ? rooms : [];
  const roomsToExport = targetRoomsList || safeRooms.filter((r) => r && r.status === "occupied" && r.current_guest);

  if ((roomsToExport?.length || 0) === 0) {
    alert("Şu anda tesiste konaklayan kayıtlı misafir bulunmuyor.");
    return;
  }

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Lütfen tarayıcınızın açılır pencere (pop-up) engelleyicisini kapatın.");
    return;
  }

  const now = new Date();
  const dateStr = formatDateTimeTR(now);

  let guestIndex = 1;
  const guestRowsHtml = (roomsToExport || [])
    .flatMap((room) => {
      if (!room) return [];
      const list: string[] = [];
      if (room.current_guest) {
        const cg = room.current_guest;
        list.push(`
          <tr>
            <td style="text-align:center; font-weight:bold;">${guestIndex++}</td>
            <td><strong>Oda #${room.room_number || ""}</strong><br/><span style="font-size:10px; color:#64748b;">${room.room_type || ""}</span></td>
            <td><strong style="letter-spacing:0.5px;">${cg.identity_no || "Belirtilmedi"}</strong></td>
            <td><strong>${cg.first_name || ""} ${cg.last_name || ""}</strong></td>
            <td>${cg.gender || "Belirtilmedi"}</td>
            <td>${formatDisplayDate(cg.birth_date)} (${cg.age || "-"} Yaş)</td>
            <td>${cg.nationality || "TC - Türkiye"}</td>
            <td>${cg.phone || "-"}</td>
            <td>${formatDisplayDate(cg.check_in_date)}</td>
            <td>${formatDisplayDate(cg.check_out_date)}</td>
            <td><span style="background:#dcfce7; color:#166534; padding:2px 6px; border-radius:4px; font-weight:bold; font-size:10px;">Ana Misafir</span></td>
          </tr>
        `);
      }

      if (Array.isArray(room.additional_guests) && room.additional_guests.length > 0) {
        room.additional_guests.forEach((ag) => {
          if (!ag) return;
          list.push(`
            <tr>
              <td style="text-align:center;">${guestIndex++}</td>
              <td>Oda #${room.room_number || ""}</td>
              <td><strong style="letter-spacing:0.5px;">${ag.identity_no || "Belirtilmedi"}</strong></td>
              <td>${ag.first_name || ""} ${ag.last_name || ""}</td>
              <td>${ag.gender || "Belirtilmedi"}</td>
              <td>${formatDisplayDate(ag.birth_date)} (${ag.age || "-"} Yaş)</td>
              <td>${ag.nationality || "TC - Türkiye"}</td>
              <td>${ag.phone || room.current_guest?.phone || "-"}</td>
              <td>${formatDisplayDate(room.current_guest?.check_in_date)}</td>
              <td>${formatDisplayDate(room.current_guest?.check_out_date)}</td>
              <td><span style="background:#f1f5f9; color:#475569; padding:2px 6px; border-radius:4px; font-size:10px;">Ek Misafir</span></td>
            </tr>
          `);
        });
      }

      return list;
    })
    .join("");

  const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>KBS Konaklayan Misafir Bildirim Listesi</title>
          <style>
            @page { size: A4 landscape; margin: 10mm; }
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; font-size: 11px; color: #0f172a; padding: 10px; margin: 0; background: #fff; }
            .header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 15px; display: flex; justify-content: space-between; align-items: flex-start; }
            .title-box { text-align: left; }
            .official-badge { font-size: 12px; font-weight: 900; color: #dc2626; text-transform: uppercase; letter-spacing: 0.5px; }
            .sub-title { font-size: 18px; font-weight: 900; color: #0f172a; margin-top: 3px; }
            .meta-info { font-size: 11px; color: #475569; margin-top: 4px; }
            .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 15px; background: #f8fafc; padding: 10px; border-radius: 8px; border: 1px solid #e2e8f0; }
            .stat-item { text-align: center; }
            .stat-label { font-size: 9px; font-weight: 800; color: #64748b; text-transform: uppercase; }
            .stat-val { font-size: 14px; font-weight: 900; color: #0f172a; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 10.5px; }
            th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
            th { background: #1e293b; color: #ffffff; font-weight: 800; font-size: 10px; text-transform: uppercase; letter-spacing: 0.3px; }
            tr:nth-child(even) { background: #f8fafc; }
            .footer { margin-top: 25px; display: flex; justify-content: space-between; align-items: flex-end; padding-top: 15px; border-top: 1px solid #cbd5e1; font-size: 10px; color: #64748b; }
            .sig-box { text-align: center; width: 220px; }
            .sig-line { border-top: 1px dashed #64748b; margin-top: 35px; padding-top: 4px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title-box">
              <div class="official-badge">T.C. İÇİŞLERİ BAKANLIĞI — KOLLUK KUVVETLERİ BİLDİRİM FORMU</div>
              <div class="sub-title">KONAKLAYAN KİMLİK BİLDİRİM LİSTESİ (KBS DÖKÜMÜ)</div>
              <div class="meta-info">1774 Sayılı Kimlik Bildirim Kanunu Uyarınca Tanzim Edilmiştir</div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 12px; font-weight: 800; color: #1e293b;">Rapor Tarihi: ${dateStr}</div>
              <div style="font-size: 10px; color: #64748b; margin-top: 2px;">LookPrice Horeca LP Otel Otomasyonu</div>
            </div>
          </div>

          <div class="stats-grid">
            <div class="stat-item">
              <div class="stat-label">Raporlanan Dolu Oda Sayısı</div>
              <div class="stat-val">${roomsToExport.length} Oda</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">Toplam Kayıtlı Konaklayan Misafir</div>
              <div class="stat-val">${guestIndex - 1} Kişi</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">Bildirim Akış Türü</div>
              <div class="stat-val" style="color:#2563eb;">Emniyet / Jandarma Bildirim Çıktısı</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width: 30px; text-align:center;">Sıra</th>
                <th>Oda No & Tipi</th>
                <th>T.C. / Pasaport No</th>
                <th>Adı Soyadı</th>
                <th>Cinsiyet</th>
                <th>Doğum Tarihi & Yaş</th>
                <th>Uyruk</th>
                <th>İletişim Tel</th>
                <th>Giriş Tarihi</th>
                <th>Çıkış Tarihi</th>
                <th>Misafir Rolü</th>
              </tr>
            </thead>
            <tbody>
              ${guestRowsHtml}
            </tbody>
          </table>

          <div class="footer">
            <div>
              <p style="margin:0; font-weight:bold;">Yasal Uyarı:</p>
              <p style="margin:2px 0 0 0;">Bu döküm tesis otomasyon kayıtlarımızdaki aktif konaklayan kimlik verilerinden resmi kolluk talebi doğrultusunda üretilmiştir.</p>
            </div>
            <div class="sig-box">
              Resepsiyon / Tesis Yetkilisi
              <div class="sig-line">İmza & Mühür</div>
            </div>
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 300);
            };
          </script>
        </body>
      </html>
    `;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
};

// Safe Isolated Print Function (Prevents Blank Page / Freeze Defects)
export const printRoomFolioHtml = (
  room: HotelRoom,
  details: any,
  payMethod: string
): void => {
  if (!room.current_guest) return;

  const printWindow = window.open("", "_blank", "width=900,height=950");
  if (!printWindow) {
    alert("Yazdırma penceresi engellendi. Lütfen tarayıcınızda açılır pencere (pop-up) izni verin.");
    return;
  }

  const todayStr = new Date().toLocaleDateString("tr-TR");

  const restaurantRowsHtml =
    Array.isArray(details.restaurantItems) && details.restaurantItems.length > 0
      ? details.restaurantItems
          .map(
            (item: any, idx: number) => `
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 10px; font-size: 12px; font-weight: 600; color: #1e293b;">${idx + 1}</td>
          <td style="padding: 10px; font-size: 12px; font-weight: 600; color: #1e293b;">${item.title}</td>
          <td style="padding: 10px; font-size: 11px; color: #64748b;">${item.category}</td>
          <td style="padding: 10px; font-size: 11px; color: #64748b;">${item.date}</td>
          <td style="padding: 10px; font-size: 12px; font-weight: 700; color: #0f172a; text-align: right;">₺${item.finalAmount.toLocaleString("tr-TR")}</td>
        </tr>
      `
          )
          .join("")
      : `<tr><td colspan="5" style="text-align:center; padding: 16px; font-size:12px; color:#94a3b8;">Kayıtlı restoran / kafeterya harcaması bulunmamaktadır.</td></tr>`;

  const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Oda #${room.room_number} Detaylı Folio Ekstresi</title>
          <style>
            @page { size: A4; margin: 12mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 20px; background: #ffffff; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0f172a; padding-bottom: 14px; margin-bottom: 20px; }
            .brand-title { font-size: 20px; font-weight: 900; letter-spacing: -0.5px; text-transform: uppercase; color: #0f172a; }
            .sub-title { font-size: 12px; font-weight: 600; color: #64748b; margin-top: 4px; }
            .badge { display: inline-block; padding: 4px 12px; background-color: #0f172a; border-radius: 9999px; font-size: 10px; font-weight: 800; color: #ffffff; text-transform: uppercase; }
            .grid-card { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; margin-bottom: 20px; }
            .info-label { font-size: 10px; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
            .info-value { font-size: 12px; font-weight: 700; color: #1e293b; }
            .section-title { font-size: 12px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; border-left: 4px solid #2563eb; padding-left: 8px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th { background: #f1f5f9; text-align: left; padding: 10px; font-size: 10px; font-weight: 800; color: #475569; text-transform: uppercase; border-bottom: 2px solid #cbd5e1; }
            .summary-box { background: #0f172a; color: #ffffff; border-radius: 16px; padding: 18px; margin-top: 20px; }
            .summary-row { display: flex; justify-content: space-between; align-items: center; padding: 6px 0; border-bottom: 1px solid #334155; font-size: 12px; }
            .summary-row.total { border-bottom: none; padding-top: 10px; font-size: 16px; font-weight: 900; color: #fbbf24; }
            .signature-box { margin-top: 40px; display: grid; grid-template-columns: 1fr 1fr; gap: 40px; text-align: center; font-size: 11px; font-weight: 700; color: #475569; }
            .sig-line { border-top: 1px dashed #cbd5e1; margin-top: 45px; padding-top: 6px; }
            .footer { margin-top: 30px; padding-top: 12px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 10px; color: #94a3b8; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="brand-title">OTEL MİSAFİR HESAP EKSTRESİ (FOLİO)</div>
              <div class="sub-title">Oda #${room.room_number} • Tesis Tipi: ${room.room_type}</div>
            </div>
            <div style="text-align: right;">
              <span class="badge">Check-Out Ekstresi</span>
              <div style="font-size: 11px; color: #64748b; margin-top: 6px;">Tarih: ${todayStr}</div>
            </div>
          </div>

          <div class="grid-card">
            <div>
              <div class="info-label">MİSAFİR KÜNYESİ</div>
              <div class="info-value">${room.current_guest.first_name} ${room.current_guest.last_name}</div>
              <div style="font-size: 11px; color: #64748b; margin-top: 2px;">TC/Pasaport: ${room.current_guest.identity_no}</div>
              <div style="font-size: 11px; color: #64748b;">Tel: ${room.current_guest.phone || "-"}</div>
            </div>
            <div>
              <div class="info-label">KONAKLAMA DETAYLARI</div>
              <div class="info-value">${details.boardTypeLabel} (${details.nights} Gece)</div>
              <div style="font-size: 11px; color: #64748b; margin-top: 2px;">Giriş: ${details.checkInDate} — Çıkış: ${details.checkOutDate}</div>
              <div style="font-size: 11px; color: #64748b;">Yaş Grubu: ${details.mainGuestAgeDetails.labelTr} (${details.mainGuestAgeDetails.discountText})</div>
            </div>
          </div>

          <div class="section-title">1. KONAKLAMA HİZMET KALEMLERİ</div>
          <table>
            <thead>
              <tr>
                <th>Hizmet Tanımı</th>
                <th>Pansiyon Tipi</th>
                <th>Süre</th>
                <th>Gecelik Fiyat</th>
                <th>Yaş İndirimi</th>
                <th style="text-align: right;">Net Tutar (₺)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="padding: 10px; font-size: 12px; font-weight: 700; color: #1e293b;">Oda Konaklama Bedeli</td>
                <td style="padding: 10px; font-size: 11px; color: #64748b;">${details.boardTypeLabel}</td>
                <td style="padding: 10px; font-size: 11px; color: #64748b;">${details.nights} Gece</td>
                <td style="padding: 10px; font-size: 11px; color: #64748b;">₺${details.nightlyRate.toLocaleString("tr-TR")}</td>
                <td style="padding: 10px; font-size: 11px; color: #16a34a; font-weight: 700;">-₺${details.roomDiscountAmount.toLocaleString("tr-TR")}</td>
                <td style="padding: 10px; font-size: 12px; font-weight: 800; color: #0f172a; text-align: right;">₺${details.netRoomRate.toLocaleString("tr-TR")}</td>
              </tr>
            </tbody>
          </table>

          <div class="section-title">2. RESTORAN & KAFETERYA HARCAMA ADİSYONLARI</div>
          <table>
            <thead>
              <tr>
                <th style="width: 40px;">#</th>
                <th>Adisyon / Sipariş Adı</th>
                <th>Kategori</th>
                <th>Tarih</th>
                <th style="text-align: right;">Tutar (₺)</th>
              </tr>
            </thead>
            <tbody>
              ${restaurantRowsHtml}
            </tbody>
          </table>

          <div class="summary-box">
            <div class="summary-row">
              <span style="color: #94a3b8;">Net Konaklama Ücreti:</span>
              <span style="font-weight: 700;">₺${details.netRoomRate.toLocaleString("tr-TR")}</span>
            </div>
            <div class="summary-row">
              <span style="color: #94a3b8;">Restoran / Kafeterya Harcamaları:</span>
              <span style="font-weight: 700;">₺${details.restaurantTotal.toLocaleString("tr-TR")}</span>
            </div>
            <div class="summary-row">
              <span style="color: #94a3b8;">Brüt Toplam Borç:</span>
              <span style="font-weight: 700;">₺${details.grossTotal.toLocaleString("tr-TR")}</span>
            </div>
            ${
              details.advancePayment > 0
                ? `
              <div class="summary-row" style="color: #4ade80;">
                <span>(-) Girişte Alınan Kapora / Ön Ödeme:</span>
                <span style="font-weight: 800;">-₺${details.advancePayment.toLocaleString("tr-TR")}</span>
              </div>
            `
                : ""
            }
            <div class="summary-row total">
              <div>
                <div>TAHSİL EDİLEN NET BALANS</div>
                <div style="font-size: 10px; font-weight: 600; color: #94a3b8; text-transform: none; margin-top: 2px;">Ödeme Yöntemi: ${payMethod}</div>
              </div>
              <div style="font-size: 22px;">₺${details.netPayableBalance.toLocaleString("tr-TR")}</div>
            </div>
          </div>

          <div class="signature-box">
            <div>
              Misafir Onayı / İmza
              <div style="font-size: 9px; font-weight: 400; color: #64748b; margin-top: 4px;">Hizmet dökümünü inceledim ve onaylıyorum.</div>
              <div class="sig-line">${room.current_guest.first_name} ${room.current_guest.last_name}</div>
            </div>
            <div>
              Resepsiyon Yetkilisi İmza
              <div style="font-size: 9px; font-weight: 400; color: #64748b; margin-top: 4px;">Ödeme tahsil edildi / Oda kapatıldı.</div>
              <div class="sig-line">Tahsil Eden / Resepsiyon</div>
            </div>
          </div>

          <div class="footer">
            <span>LookPrice Horeca LP Otel Otomasyon Sistemleri</span>
            <span>Resmi Müşteri Ekstre Belgesi</span>
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 300);
            };
          </script>
        </body>
      </html>
    `;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
};

// Safe Excel/CSV Export Function
export const exportHotelRoomsCsv = (rooms: HotelRoom[]): void => {
  const headers = [
    "Oda No",
    "Oda Tipi",
    "Kapasite",
    "Durum",
    "Misafir Ad Soyad",
    "TC / Pasaport",
    "Giriş Tarihi",
    "Çıkış Tarihi",
    "Folio Bakiye (TL)",
  ];
  const rows = rooms.map((room) => [
    room.room_number,
    room.room_type,
    room.capacity,
    room.status === "occupied"
      ? "Dolu"
      : room.status === "vacant"
      ? "Boş"
      : room.status === "maintenance"
      ? "Bakımda"
      : room.status === "staff"
      ? "Personel"
      : "Devre Dışı",
    room.current_guest ? `${room.current_guest.first_name} ${room.current_guest.last_name}` : "-",
    room.current_guest ? room.current_guest.identity_no : "-",
    room.current_guest ? room.current_guest.check_in_date : "-",
    room.current_guest ? room.current_guest.check_out_date : "-",
    room.folio ? room.folio.total_amount : 0,
  ]);

  const csvContent = "\uFEFF" + [headers.join(";"), ...rows.map((r) => r.map((c) => `"${c}"`).join(";"))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `Otel_Oda_Raporu_${new Date().toISOString().split("T")[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
